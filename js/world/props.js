// Isometric furniture and actors are drawn over the textured habitat.
//
// Draw functions receive (ctx, ox, oy, prop, t):
//   ox, oy — screen center of the prop's anchor tile (camera already applied)
//   prop   — the zone's prop entry ({type, x, y, ...extras})
//   t      — time in seconds, for subtle animation (water, glows)

import { neon, diploma, aquarium, villaCabana, poolLounger } from './luxury.js';
import { drawVillas } from './villa-exterior.js';
import { registryDesk, visitorLedger } from './civic-interiors.js';
import { LQ_STORIES, MEETINGS } from '../data/legalquants.js';
import { PAL, shade, litGradient } from '../engine/palette.js';
import { drawJudgeChair } from '../entities/robots.js';
import { silk } from '../entities/regalia.js';
import { drawRobotJustice, drawAssemblyJudge } from '../entities/justices.js';
import { chairRow } from '../data/mars-court.js';
import { texture } from '../engine/habitat.js';
import { drawScreen } from './exhibits.js';
import { drawHoursWall } from './hours-wall.js';
import { drawDartboard } from '../ui/darts.js';
import { fir, cropBed, cropHit, drawFoliage, beachPalm, parasol, rock } from './planting.js';
import { goldPlaque } from './signs.js';
import { drawLiftBay } from './lift-bay.js';
import { drawDeskPlate } from './desk-plate.js';
import { projectionGuest } from './holograms.js';
import { FOUNDER, drawLobbyKiosk } from './lq-lobby.js';
import { drawTower, drawMapWall, drawConsoleScreen } from './regulatory-room.js';
import { BUILDINGS } from './buildings.js';
// Screen offset of a point (u, v) tiles away from the anchor tile center.
function p(ox, oy, u, v) {
  return { x: ox + (u - v) * 32, y: oy + (u + v) * 16 };
}

// Iso box: footprint min-corner at tile offset (x, y), size w×h tiles,
// extruded z px tall, floating `lift` px above the ground.
export function box(ctx, ox, oy, x, y, w, h, z, color, lift = 0) {
  const N = p(ox, oy, x, y), E = p(ox, oy, x + w, y);
  const S = p(ox, oy, x + w, y + h), W = p(ox, oy, x, y + h);
  const top = z + lift;
  // Thin slabs and trims stay flat; anything with real height gets lit faces
  // that fall off toward the floor, a bright top edge and a contact line.
  const lit = z >= 9 && color.charCodeAt(0) === 35;
  // left face (W -> S)
  ctx.fillStyle = lit ? litGradient(ctx, 0, S.y - top, 0, S.y - lift, color, -0.04, -0.17) : shade(color, -0.1);
  quad(ctx, W.x, W.y - top, S.x, S.y - top, S.x, S.y - lift, W.x, W.y - lift);
  // right face (S -> E)
  ctx.fillStyle = lit ? litGradient(ctx, 0, S.y - top, 0, S.y - lift, color, -0.17, -0.3) : shade(color, -0.22);
  quad(ctx, S.x, S.y - top, E.x, E.y - top, E.x, E.y - lift, S.x, S.y - lift);
  // top face
  ctx.fillStyle = lit ? litGradient(ctx, N.x, N.y - top, S.x, S.y - top, color, 0.13, 0.05) : shade(color, 0.08);
  quad(ctx, N.x, N.y - top, E.x, E.y - top, S.x, S.y - top, W.x, W.y - top);
  if (!lit) return;
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.moveTo(W.x, W.y - top); ctx.lineTo(S.x, S.y - top); ctx.lineTo(E.x, E.y - top); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.moveTo(S.x, S.y - top + 0.6); ctx.lineTo(S.x, S.y - lift); ctx.stroke();
  if (lift < 4) {
    ctx.strokeStyle = 'rgba(8,8,14,0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(W.x, W.y - lift); ctx.lineTo(S.x, S.y - lift); ctx.lineTo(E.x, E.y - lift); ctx.stroke();
  }
}

function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

// A flat-topped slab over any four-point footprint (tile units, listed
// back-left, back-right, front-right, front-left). Draws the front face, the
// right end and the top: the angled wings of the justices' bench use it.
function slab(ctx,ox,oy,pts,z,lift,color) {
  const P=pts.map(([u,v])=>p(ox,oy,u,v)), top=z+lift;
  ctx.fillStyle=shade(color,-.1);  quad(ctx,P[3].x,P[3].y-top,P[2].x,P[2].y-top,P[2].x,P[2].y-lift,P[3].x,P[3].y-lift);
  ctx.fillStyle=shade(color,-.22); quad(ctx,P[2].x,P[2].y-top,P[1].x,P[1].y-top,P[1].x,P[1].y-lift,P[2].x,P[2].y-lift);
  ctx.fillStyle=shade(color,.08);  quad(ctx,P[0].x,P[0].y-top,P[1].x,P[1].y-top,P[2].x,P[2].y-top,P[3].x,P[3].y-top);
}
// A detail plane along any edge from tile point `a` to `b`: x runs along the
// edge at 32 units per tile, y is vertical. `draw` receives the edge length.
function edgeFace(ctx,ox,oy,a,b,lift,draw) {
  const A=p(ox,oy,a[0],a[1]),B=p(ox,oy,b[0],b[1]),L=Math.hypot(b[0]-a[0],b[1]-a[1])*32;
  ctx.save();ctx.transform((B.x-A.x)/L,(B.y-A.y)/L,0,1,A.x,A.y-lift);draw(L);ctx.restore();
}

function ball(ctx, x, y, r, color) {
  ctx.fillStyle = shade(color, -0.05);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade(color, 0.15);
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

// Soft contact shadow: a dark core under the object fading to nothing.
export function shadow(ctx, ox, oy, w = 1, h = 1) {
  const c = p(ox, oy, (w - 1) / 2, (h - 1) / 2);
  ctx.save();
  ctx.translate(c.x + 3, c.y + 2);
  ctx.scale(w * 30, h * 15);
  const g = ctx.createRadialGradient(0, 0, 0.25, 0, 0, 1);
  g.addColorStop(0, 'rgba(10,10,18,0.34)');
  g.addColorStop(0.7, 'rgba(10,10,18,0.12)');
  g.addColorStop(1, 'rgba(10,10,18,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Books along a shelf face for bookshelves / library stacks.
function spines(ctx, x, y, count, seed) {
  const colors = [PAL.burgundy, PAL.navy, PAL.archiveGreen, PAL.brass, PAL.stone];
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[(seed + i * 3) % colors.length];
    ctx.fillRect(x + i * 6, y - 10 + ((seed + i) % 3), 4, 10 - ((seed + i) % 3));
  }
}

// Detail planes follow the actual furniture surfaces, including their perspective.
function face(ctx,ox,oy,u,v,lift,draw) {
  const at=p(ox,oy,u,v); ctx.save();ctx.transform(1,.5,0,1,at.x,at.y-lift);draw();ctx.restore();
}
// The plane of constant u (a box's right face); x runs toward the back wall.
function faceU(ctx,ox,oy,u,v,lift,draw) {
  const at=p(ox,oy,u,v); ctx.save();ctx.transform(1,-.5,0,1,at.x,at.y-lift);draw();ctx.restore();
}
// Wall-mounted art sits on the back wall plane (v = -.5 from a y=1 anchor).
const WALL_V = -.49;
function frame(ctx,x,y,w,h,border,color) {
  ctx.fillStyle=shade(color,-.18);ctx.fillRect(x-border,y-border,w+border*2,h+border*2);
  ctx.fillStyle=color;ctx.fillRect(x-border+.6,y-border+.6,w+border*2-1.2,h+border*2-1.2);
  ctx.fillStyle='#00000040';ctx.fillRect(x,y,w,h);
}
function pin(ctx,x,y,color) {
  ctx.fillStyle='#00000044';ctx.beginPath();ctx.arc(x+.6,y+.8,1.3,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,1.3,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffffff88';ctx.fillRect(x-.6,y-.7,.6,.6);
}
// Low cabinet with a row of drawer/door fronts on its visible face.
function credenza(ctx,ox,oy,u,v,w,d,z,color,doors=2) {
  box(ctx,ox,oy,u+.04,v+.04,w-.08,d-.08,3,'#2a1e16');
  box(ctx,ox,oy,u,v,w,d,z-5,color,3);
  box(ctx,ox,oy,u-.03,v-.03,w+.06,d+.06,2.5,shade(color,.08),z-2);
  face(ctx,ox,oy,u,v+d,3,()=>{
    const span=w*32,step=span/doors;
    for(let i=0;i<doors;i++){
      ctx.strokeStyle=shade(color,-.3);ctx.lineWidth=.7;ctx.strokeRect(i*step+2,-(z-5)+2.5,step-4,z-10);
      ctx.strokeStyle=shade(color,.18);ctx.lineWidth=.4;ctx.strokeRect(i*step+3.2,-(z-5)+3.7,step-6.4,z-12.4);
      ctx.fillStyle=PAL.brassLight;ctx.fillRect(i*step+step/2-2,-(z-5)/2-1,4,1.2);
    }
  });
}
// Stepped vertical blend; prop art sticks to flat color strings (no gradients).
function bands(ctx,x,y,w,h,top,bottom,steps=6) {
  for(let i=0;i<steps;i++){ctx.fillStyle=shade(top,(i/(steps-1))*(bottom-0));ctx.fillRect(x,y+h*i/steps,w,h/steps+.3);}
}
function glow(ctx,x,y,r,rgb,alpha) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(${rgb},${Math.min(1,alpha*1.5)})`);g.addColorStop(.45,`rgba(${rgb},${alpha*.5})`);g.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function bottle(ctx,x,base,color,tall=12) {
  ctx.fillStyle=shade(color,-.15);ctx.fillRect(x,base-tall,4,tall);
  ctx.fillStyle=color;ctx.fillRect(x+.6,base-tall,2.2,tall);
  ctx.fillStyle=shade(color,-.2);ctx.fillRect(x+1.2,base-tall-4,1.6,4.5);
  ctx.fillStyle='#e9dcb8';ctx.fillRect(x+.5,base-tall*.55,3,3);
  ctx.fillStyle='#ffffff40';ctx.fillRect(x+.6,base-tall+1,.6,tall-2);
}
function leaf(ctx,x,y,len,angle,color) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(len/2,0,len/2,len/4.2,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffffff26';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(1,0);ctx.lineTo(len-1,0);ctx.stroke();
  ctx.restore();
}
function surface(ctx,ox,oy,u,v,lift,draw) {
  const at=p(ox,oy,u,v);ctx.save();ctx.transform(1,.5,-1,.5,at.x,at.y-lift);draw();ctx.restore();
}
function stroke(ctx,points,color,width=1) {
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}
function roundRect(ctx,x,y,w,h,r,color) {ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function table(ctx,ox,oy,w,h,color=PAL.woodDark,lift=31) {
  for (const u of [-.29,w-.75]) for (const v of [-.23,h-.75]) {
    box(ctx,ox,oy,u,v,.12,.12,lift-3,color);
    box(ctx,ox,oy,u-.015,v-.015,.15,.15,3,'#a28b63');
  }
  box(ctx,ox,oy,-.34,-.29,w-.28,h-.28,4,color,lift-5);
  box(ctx,ox,oy,-.43,-.38,w-.1,h-.1,4,color,lift);
  surface(ctx,ox,oy,-.36,-.31,lift+4,()=>{
    for (let y=2;y<(h-.24)*32;y+=4) stroke(ctx,[[1,y],[(w-.25)*32,y+Math.sin(y)*.5]],'rgba(223,193,138,.12)',.6);
    ctx.strokeStyle='#d7b98155';ctx.lineWidth=.8;ctx.strokeRect(1,1,(w-.25)*32-2,(h-.25)*32-2);
  });
}
function papers(ctx,ox,oy,u,v,lift) {
  surface(ctx,ox,oy,u,v,lift,()=>{
    roundRect(ctx,0,0,15,19,1,'#c4bb9d');roundRect(ctx,-1,-2,15,19,1,'#f0ecdf');
    for (let y=2;y<12;y+=3) stroke(ctx,[[2,y],[10-(y%2)*2,y]],'#969d95',.6);
    stroke(ctx,[[11,6],[11,17]],'#253e55',1.2);
  });
}
// `back` turns the screen toward the person seated north of the desk: the
// camera sees the panel's rear instead of the display.
function monitor(ctx,ox,oy,u,v,lift,back=false) {
  surface(ctx,ox,oy,u+.1,v+.08,lift,()=>roundRect(ctx,0,0,14,8,1,'#646f73'));
  face(ctx,ox,oy,u,v,lift,()=>{
    roundRect(ctx,11,-12,3,14,1,'#7b898c');
    if(back){
      roundRect(ctx,-4,-37,37,26,2,'#2e3a40');
      roundRect(ctx,6,-31,18,13,1,'#3b474e');
      for(let y=-29;y<-20;y+=2.4)stroke(ctx,[[8,y],[22,y]],'#242d33',.7);
      ctx.fillStyle='#8fa3a8';ctx.beginPath();ctx.arc(14.5,-15.5,1.2,0,Math.PI*2);ctx.fill();
      return;
    }
    roundRect(ctx,-4,-37,37,26,2,'#17252d');
    roundRect(ctx,-2,-35,33,21,1,'#d3e2df');
    ctx.fillStyle='#305c63';ctx.fillRect(-2,-35,33,4);
    ctx.fillStyle='#92aaa8';ctx.fillRect(0,-29,6,13);
    for(let y=-28;y<-16;y+=4){ctx.fillStyle='#adbdb5';ctx.fillRect(9,y,18,2);ctx.fillStyle='#e8efe4';ctx.fillRect(10,y+.4,11,.6);}
    ctx.fillStyle='#90d4b2';ctx.fillRect(27,-12.5,2,1);
    stroke(ctx,[[30,-34],[24,-15]],'#ffffff33',2);
  });
}
// A dark operations terminal: the same stand as `monitor`, green text, a live bar graph.
function terminalMonitor(ctx,ox,oy,u,v,lift,t,seed=0) {
  surface(ctx,ox,oy,u+.1,v+.08,lift,()=>roundRect(ctx,0,0,14,8,1,'#3a424c'));
  face(ctx,ox,oy,u,v,lift,()=>{
    roundRect(ctx,11,-12,3,14,1,'#4a525c');
    roundRect(ctx,-4,-37,37,26,2,'#0b1116');
    roundRect(ctx,-2,-35,33,21,1,'#06100c');
    ctx.fillStyle='#5ad47a';
    for(let i=0;i<6;i++){ctx.fillRect(0,-33+i*3.2,6+((seed*7+i*5)%14),1.1);}
    for(let k=0;k<10;k++){const h=3+((Math.sin(t*1.7+k*1.3+seed)+1)*4);ctx.fillStyle=k%3?'#3f9f5c':'#7fb0ff';ctx.fillRect(10+k*2,-15-h,1.4,h);}
    ctx.fillStyle=Math.floor(t*2)%2?'#5ad47a':'#06100c';ctx.fillRect(27,-12.5,2,1);
  });
}
function workstation(ctx,ox,oy,prop={},executive=false) {
  const w=executive?3:2, top=37, width=32*w, north=prop.screen==='n';
  // Project the desk front, writing surface and equipment on the same axes.
  // This keeps the drawers upright and all four corners on the desk footprint.
  box(ctx,ox,oy,-.43,-.39,w-.14,.82,31,'#5a301b',2);
  const walnut=texture('walnutdesk');
  face(ctx,ox,oy,-.43,.43,33,()=>{
    const span=width-4.48;
    if (walnut) {
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,span,31);ctx.clip();
      // The original panel descends 310 pixels over its 1120-pixel length.
      ctx.scale(span/1120,31/348);
      ctx.transform(1,-310/1120,0,1,0,0);
      ctx.drawImage(walnut,64,292,1120,664,0,0,1120,664);
      ctx.restore();
    }
    ctx.strokeStyle='#d9a962';ctx.lineWidth=.7;ctx.strokeRect(1,2,span-2,27);
    if(executive && prop.style!=='files') {
      roundRect(ctx,span/2-15,6,30,7,1,'#d4ad65');
      ctx.fillStyle='#322314';ctx.textAlign='center';ctx.font='bold 5px Georgia';ctx.fillText('PARTNER',span/2,11.5);
    }
  });
  box(ctx,ox,oy,-.48,-.46,w-.04,.94,4,'#7b4625',top-4);
  surface(ctx,ox,oy,-.48,-.46,top,()=>{
    roundRect(ctx,2,2,width-5.3,26,1,prop.defense?'#682731':'#243b2c');
    ctx.strokeStyle='#c09556';ctx.lineWidth=.6;ctx.strokeRect(3,3,width-7.3,24);
  });
  // Desktop coordinates in pixels from the back-left corner of the leather.
  const at=(x,y)=>[x/32-.48,y/32-.46];
  function keyboard(x,y) {
    surface(ctx,ox,oy,...at(x,y),top+.6,()=>{
      roundRect(ctx,0,0,21,7,1,'#242c2e');
      for(let j=1;j<6;j+=1.6)for(let i=1;i<20;i+=2){ctx.fillStyle='#afb9b8';ctx.fillRect(i,j,1.3,1);}
      roundRect(ctx,23,0,4,6,1.7,'#a5b4b1');
    });
  }
  function cup(x,y) {
    const c=p(ox,oy,...at(x,y));
    const base=c.y-top;
    roundRect(ctx,c.x-3,base-7,6,8,2,'#e4ceb0');
    ellipse(ctx,c.x,base-7,3.3,1.7,'#fff7e6');ellipse(ctx,c.x,base-7,2.3,1,'#6b321c');
    ctx.strokeStyle='#eadabd';ctx.lineWidth=1;ctx.beginPath();ctx.arc(c.x+3,base-4,2, -1.6,1.6);ctx.stroke();
  }
  if(prop.style==='files'){
    // Counsel's law reports, fountain pen and wax seal on oxblood leather.
    if(prop.defense){
      for(const [i,binding] of ['#16364b','#753323','#193a39'].entries()){
        const u=-.31+i*.018,v=-.29-i*.018,h=top+1+i*5;
        for(const z of [h,h+4])box(ctx,ox,oy,u,v,.62,.51,1,binding,z);
        box(ctx,ox,oy,u+.02,v+.01,.58,.48,3,'#ecd6a1',h+1);
        box(ctx,ox,oy,u,v+.45,.62,.06,5,binding,h);
        face(ctx,ox,oy,u,v+.51,h,()=>{
          for(const mark of [2,4,16,18])stroke(ctx,[[mark,-4],[mark,0]],'#e9b958',.8);
        });
      }
      surface(ctx,ox,oy,...at(29,6),top+2,()=>{
        stroke(ctx,[[0,14],[3,0]],'#161622',2.8);
        stroke(ctx,[[0,15],[.6,12]],'#f6cd6a',1.9);
      });
    }else legalpad(ctx,ox,oy,...at(7,5),top+1);
    papers(ctx,ox,oy,...at(37,4),top+1);
    if(prop.defense){
      const seal=p(ox,oy,...at(53,16));
      ellipse(ctx,seal.x,seal.y-top-2,3,1.7,'#a62221');
      ellipse(ctx,seal.x,seal.y-top-2,1.5,.7,'#ee9b57',.55);
    }
    const lamp=p(ox,oy,...at(76,9)),y=lamp.y-top;
    ellipse(ctx,lamp.x,y,7,3,'#aa804c');
    ctx.fillStyle='#d2ad61';ctx.fillRect(lamp.x-1,y-20,2,20);
    glow(ctx,lamp.x,y-15,17,'255,207,122',.42);
    roundRect(ctx,lamp.x-11,y-22,22,8,4,prop.defense?'#20416c':'#155f43');
    ellipse(ctx,lamp.x,y-15,10,1.5,'#ffffac');
    return;
  }
  const panel=(x,y)=>monitor(ctx,ox,oy,...at(x-13,y),top+.5,north);
  if (north) {
    keyboard(width/2-11,4);
    if (executive) {
      legalpad(ctx,ox,oy,...at(5,5),top+1);
      papers(ctx,ox,oy,...at(66,4),top+1);
    }
    if(prop.deskId) {
      // Keep the seated associate in view between the display and coffee mug.
      panel(15,20);
      cup(width-5,18);
    } else {
      panel(width/2,17);
      cup(width-7,14);
    }
  } else {
    const dual=prop.monitors?.()===2;
    if (dual) { panel(14,6);panel(48,6); }
    else panel(32,6);
    papers(ctx,ox,oy,...at(4,10),top+1);
    keyboard(21,20);
    if(prop.phone?.()) surface(ctx,ox,oy,...at(52,16),top+1,()=>{
      roundRect(ctx,0,0,6,11,1,'#12191b');roundRect(ctx,.7,1,4.6,8,1,'#5bb9ce');
    });
    else cup(55,21);
  }
}
// A yellow legal pad with a few lines of handwriting and a pen laid across it.
function legalpad(ctx,ox,oy,u,v,lift) {
  surface(ctx,ox,oy,u,v,lift,()=>{
    roundRect(ctx,.6,.6,14,19,1,'#b8a45a');
    roundRect(ctx,-.6,-1.4,14,19,1,'#f2df7c');
    ctx.fillStyle='#b4913a';ctx.fillRect(-.6,-1.4,14,2.2);
    for(let y=3;y<16.5;y+=2.6)stroke(ctx,[[.2,y],[12.6,y]],'#93a9cb',.5);
    stroke(ctx,[[2.4,1.4],[2.4,17]],'#d47070',.6);
    for(let y=4.2;y<11;y+=2.6)stroke(ctx,[[3.6,y],[4.4+((y*7)%5)+4,y]],'#3b4a78',.7);
    stroke(ctx,[[3.5,15.5],[14.5,6.5]],'#1d2a44',1.7);stroke(ctx,[[3.5,15.5],[5.3,14]],'#cfc6a8',1.7);
  });
}

// An upholstered client chair `du` tiles along the row; `n` turns it to face
// the back wall.
function clientChairAt(ctx,ox,oy,du,n) {
  for(const u of [-.25,.22])for(const v of [-.22,.24])box(ctx,ox,oy,du+u,v,.09,.09,16,'#503e31');
  box(ctx,ox,oy,du-.3,-.28,.65,.65,7,'#6f4146',16);
  box(ctx,ox,oy,du-.3,n?.21:-.33,.65,.12,28,'#63383f',21);
  if(n) face(ctx,ox,oy,du-.25,.33,21,()=>{roundRect(ctx,0,-25,17,21,3,shade('#63383f',-.08));stroke(ctx,[[2,-14],[15,-14]],'#ae818133',.5);});
  else face(ctx,ox,oy,du-.25,-.2,21,()=>{roundRect(ctx,0,-25,17,21,3,'#81565a');ctx.strokeStyle='#ae818166';ctx.lineWidth=.5;ctx.strokeRect(2,-23,13,17);});
  for(const u of [-.34,.3])box(ctx,ox,oy,du+u,-.05,.09,.42,3,'#8b6647',28);
}

// Bed art shared by the single bed and the queen. `depth` is the footprint depth
// in tiles along v. The bed stands against the back wall, so the headboard
// runs along the far (north) edge and is painted first: the camera sees its
// padded face above the pillows, with everything else lying in front of it.
function drawBed(ctx,ox,oy,{ depth, quilt, panel, pillows, throw: throwColor }) {
  const beds=texture('tudorbed');
  if (beds) {
    const half=beds.width/2;
    // Align the footboard to the back wall and keep the frame's posts vertical.
    ctx.save();ctx.translate(ox-16,oy+5);
    ctx.transform(1,.19,0,1,0,0);
    ctx.drawImage(beds,throwColor?half:0,0,half,beds.height,-81,-67,162,137);
    ctx.restore();
    return;
  }
  const near=depth-.3, far=-.35, W='#5a3b29';
  // headboard: two turned posts with finials, a tall panel and a rounded top rail
  for(const u of [-.5,1.4]){box(ctx,ox,oy,u,far-.14,.1,.1,46,W);const f=p(ox,oy,u+.05,far-.09);ball(ctx,f.x,f.y-49,2.6,'#8a6a4a');}
  box(ctx,ox,oy,-.4,far-.1,1.8,.1,36,W,4);
  box(ctx,ox,oy,-.42,far-.13,1.84,.14,2.5,'#7a5a3e',40);
  face(ctx,ox,oy,-.4,far,4,()=>{
    const w=1.8*32;
    roundRect(ctx,2,-33,w-4,27,3,panel);
    ctx.strokeStyle='#00000033';ctx.lineWidth=.6;ctx.strokeRect(3.5,-31.5,w-7,24);
    for(let x=7;x<w-4;x+=6.5)for(const y of [-29.5,-24.5]){ctx.fillStyle='#00000040';ctx.beginPath();ctx.arc(x,y,.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffffff30';ctx.fillRect(x-.6,y-1.6,1.2,.6);}
    ctx.fillStyle='#ffffff14';ctx.fillRect(3,-32,w-6,2);
  });
  // frame on its near legs, then the mattress
  for(const u of [-.36,1.28])box(ctx,ox,oy,u,near-.06,.08,.08,5,'#4f3420');
  box(ctx,ox,oy,-.4,far,1.8,near-far+.05,8,'#66503e',5);
  box(ctx,ox,oy,-.34,far+.04,1.68,near-far-.04,9,'#e8e1cf',13);
  // pillows against the headboard, spaced across the width
  const span=1.6, pw=Math.min(.52,(span-.06*(pillows-1))/pillows), u0=-.3+(span-pillows*pw-.06*(pillows-1))/2;
  for(let i=0;i<pillows;i++){const u=u0+i*(pw+.06);box(ctx,ox,oy,u,far+.07,pw,.26,4,'#d8d0bc',22);box(ctx,ox,oy,u+.01,far+.08,pw-.02,.24,1.5,'#f4efe3',25);}
  // quilt over the near two thirds, turned down toward the pillows, draped over the foot
  const qv=far+.36, qd=near-qv-.02;
  box(ctx,ox,oy,-.3,qv,1.6,qd,3,quilt,20);
  box(ctx,ox,oy,-.3,qv,1.6,.12,1,shade(quilt,.12),23);
  box(ctx,ox,oy,-.3,near-.05,1.6,.05,10,shade(quilt,-.05),12);
  surface(ctx,ox,oy,-.3,qv+.14,23.5,()=>{const w=1.6*32,h=(qd-.16)*32;for(let x=5;x<w;x+=7)stroke(ctx,[[x,1],[x,h-1]],'#ffffff22',.6);for(let y=4;y<h;y+=7)stroke(ctx,[[0,y],[w,y]],'#00000018',.6);});
  if(throwColor)box(ctx,ox,oy,-.22,qv+qd*.5,1.44,Math.min(.3,qd*.3),1.5,throwColor,23.5);
  // low footboard rail along the near edge
  box(ctx,ox,oy,-.4,near,1.8,.06,16,W,5);
  for(const u of [-.42,1.36])box(ctx,ox,oy,u,near-.01,.08,.08,19,W,4);
}

// ---------------------------------------------------------------------------
// Prop registry. w/h = tile footprint, solid = blocks walking.
// `interactLabel` marks clickable resource nodes (main.js wires the actions).
// ---------------------------------------------------------------------------
function ellipse(ctx,x,y,rx,ry,color,line=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
  else {ctx.fillStyle=color;ctx.fill();}
}

function lightPool(ctx,x,y,size,tint) {
  const g=ctx.createRadialGradient(x,y,0,x,y,size);
  g.addColorStop(0,tint+'bb');g.addColorStop(.48,tint+'3a');g.addColorStop(1,tint+'00');
  ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2);
}

// Coarse continental silhouettes for the decorative lobby projection.
const earthDots = [];
const coast=[[24,12,22,24],[18,28,20,10],[31,-16,11,20],[-106,49,34,21],[-88,26,11,14],
      [-61,-9,18,18],[-68,-31,8,23],[79,54,78,19],[21,49,25,13],[83,26,14,16],[112,34,19,18],
      [134,-25,20,13],[-42,70,13,16],[-151,62,16,8],[45,20,14,8]];
for (let lat=-60;lat<=78;lat+=2.2){
  const a=lat*Math.PI/180;
  for(let lng=-180;lng<180;lng+=2.1/Math.cos(a)){
    const grain=Math.sin(lng*17+lat*9);
    if (coast.some(([x,y,w,h])=>((lng-x)/w)**2+((lat-y)/h)**2<1+grain*.18))
      earthDots.push({lon:lng*Math.PI/180,r:68*Math.cos(a),y:68*Math.sin(a),city:grain>.98});
  }
}

function plinth(ctx,x,y,r,mint=false) {
  const g=ctx.createLinearGradient(x-r,y,x+r,y);
  ['#160f0d','#88633d','#291a12','#714323','#191715','#a3734c','#281c15'].forEach((c,i)=>g.addColorStop(i/6,c));
  for(let j=0;j<=14;j+=2) ellipse(ctx,x,y-j,r,r*.48,j===4||j===12?(mint?'#7affce':'#ffdf99'):g);
  ellipse(ctx,x,y-14,r-3,r*.48-2,mint?'#122423':'#593322');
  ellipse(ctx,x,y-14,r-6,r*.48-4,mint?'#8dffd7':'#f8c473',1);
}

// Reuse the lobby's brass double doors and walnut frame in the same
// sloping plane, preserving the residents' plates and functioning bell.
const tudorFrame={dx:-16,dy:8,w:64,h:119};
function tudorDoorHit(renderer,prop,mx,my){
  const pt=renderer.worldToScreen(prop.x,prop.y);
  const {dx,dy,w,h}=prop.bay||tudorFrame;
  const u=(mx-pt.x)/renderer.viewScale-dx;
  const v=(my-pt.y)/renderer.viewScale-dy-u*.5;
  return Math.abs(u)<w/2 && v<=7 && v>=-h;
}
function tudorDoor(ctx,x,y,prop){
  const atlas=texture('room-lobby'),lift=prop.type==='elevator';
  const {dx,dy}=prop.bay||tudorFrame;
  ctx.save();
  ctx.transform(1,.5,0,1,x+dx,y+dy);
  if(prop.bay){
    drawLiftBay(ctx,prop);
    ctx.scale(1.1,1.1);
  }
  if(atlas){
    ctx.save();
    ctx.beginPath();ctx.rect(-26,-87,52,88);ctx.clip();
    ctx.transform(.62,-.285,0,.62,-26,-87);
    ctx.drawImage(atlas,907,381,84,181,0,0,84,181);
    ctx.restore();
  }else{
    ctx.fillStyle='#412415';ctx.fillRect(-26,-87,52,87);
    for(const u of [-19,1]){ctx.fillStyle='#d5a252';ctx.fillRect(u,-78,18,77);}
  }
  if(lift){
    ctx.fillStyle='#27170e';ctx.beginPath();ctx.arc(0,-87,10,Math.PI,2*Math.PI);ctx.fill();
    ctx.strokeStyle='#e7b863';ctx.lineWidth=1;ctx.stroke();
    stroke(ctx,[[0,-87],[5,-94]],'#ffeaa3',1);
    goldPlaque(ctx,0,-108,36,12,'LIFT',7);
  }else{
    const [unit,...rest]=String(prop.plate||'').split('|');
    const lines=(rest.join(' ')||'Vacant').match(/.{1,14}(?:\s|$)|.{1,14}/g);
    const h=10+lines.length*7;
    goldPlaque(ctx,0,-91-h/2,61,h,[unit||'—',...lines.map(s=>s.trim())],6.2);
  }
  ctx.fillStyle='#d7a657';ctx.fillRect(27,-49,5,10);
  ellipse(ctx,29.5,-44,1.7,1.7,prop.mine||lift?'#93edc1':'#36241d');
  ctx.restore();
}

function leatherSofa(ctx,x,y,mirror) {
  const img=texture('chesterfield');
  ctx.save();ctx.translate(x,y);if(mirror)ctx.transform(-1,.22,0,1,0,0);
  if (img) ctx.drawImage(img,-65,-64,130,90);
  else {
    box(ctx,0,0,-1.5,-.46,3,.92,22,'#8f4829');
    box(ctx,0,0,-1.5,-.48,3,.23,25,'#64311c',22);
  }
  ctx.restore();
}

import { dusk, viewMinute } from '../day.js';
import { paintFacade } from './facades.js';
import { EAST_LOTS } from './east.js';
import { marketPrices } from './prices.js';

function cutout(ctx,x,y,part,size){
  const img=texture('desert');
  if(!img)return false;
  const [u,v,r,b]=[[30,0,601,604],[640,0,1216,606],[55,607,603,1236],[637,661,1248,1196]][part];
  const width=size*(r-u)/(b-v);
  ctx.drawImage(img,u,v,r-u,b-v,x-width/2,y-size+9,width,size);
  return true;
}
// Project a tall cabinet's sides and top. The wardrobe overlaps the right edge
// of the shorter coffee stand, so the two have distinct clickable fronts.
function cabinetHit(left,right,top,bottom) {
  return (renderer,prop,mx,my)=>{
    const at=renderer.worldToScreen(prop.x,prop.y);
    const x=(mx-at.x)/renderer.viewScale,y=(my-at.y)/renderer.viewScale;
    const taper=Math.abs(x-(left+right)/2)*.5;
    return x>=left && x<=right && y>=top+taper && y<=bottom-taper;
  };
}

// The private aisle, chair drawings and hit targets share the angled dais.
const daisHeight = 15;
const benchChairs = Array.from({length: 9}, (_, seat) => {
  const row = chairRow(seat), front = row + .75;
  return { ...p(0, -daisHeight, seat, row), plate: p(0, -29, seat, front) };
});

// Rasterize each static sculpture once. Keep them separate so the existing
// depth sort can still put a visitor behind one plinth and in front of another.
const bustArt = new WeakMap();
function bustImage(prop) {
  if(!bustArt.has(prop)) {
    const image=document.createElement('canvas');
    image.width=44*3;image.height=88*3;
    const ctx=image.getContext('2d');
    ctx.scale(3,3);
    PROPS.bust.carve(ctx,22,76,prop);
    bustArt.set(prop,image);
  }
  return bustArt.get(prop);
}
export function warmBusts(hall) {
  const pending=hall.props.filter(p=>p.type==='bust' && !bustArt.has(p));
  function batch(){
    for(let i=0;i<3 && pending.length;i++) bustImage(pending.pop());
    if(pending.length) requestAnimationFrame(batch);
  }
  if(pending.length)requestAnimationFrame(batch);
}

export const PROPS = {
  founder:FOUNDER,
  // A curved walnut cabinet, a glowing horseshoe and paper title strips.
  jukebox: {w:1,h:1,solid:true,hitTest:cabinetHit(-24,24,-91,11),draw(ctx,x,y,prop) {
    const lit = prop.on();
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='#10080ab0';ctx.beginPath();ctx.ellipse(0,2,28,10,0,0,Math.PI*2);ctx.fill();
    ctx.transform(1,.16,0,1,-4,6);
    for (const [dx,dy,w,color] of [[7,-7,41,'#37181a'],[3,-4,42,'#804024'],[0,0,42,'#471f18']]) {
      roundRect(ctx,dx-w/2,dy-89,w,89,[w/2,w/2,3,3],color);
    }
    ctx.save();
    if(lit){ctx.shadowColor='#ff9946';ctx.shadowBlur=8;}
    roundRect(ctx,-19,-87,38,82,[19,19,2,2],lit?'#ffbb57':'#986534');
    ctx.restore();
    roundRect(ctx,-16,-84,32,78,[16,16,2,2],'#932f30');
    roundRect(ctx,-14,-82,28,73,[14,14,2,2],lit?'#8ae6d3':'#59736c');
    roundRect(ctx,-12,-80,24,70,[12,12,1,1],'#241920');
    for(const [r,color] of [[9,'#795043'],[7,'#17181d'],[3,'#ff7045'],[1,'#fff1bb']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,-68,r,0,Math.PI*2);ctx.fill();
    }
    roundRect(ctx,-17,-59,34,18,2,'#462523');
    for(const side of [-14,1])for(let i=0;i<4;i++){
      ctx.fillStyle=i%2?'#ffbd9c':'#fff4ce';ctx.fillRect(side,-57+i*3.5,13,2.6);
    }
    roundRect(ctx,-20,-42,40,4,1,'#f8ce82');
    for(let i=-3;i<=3;i++)roundRect(ctx,i*3-0.8,-34,1.6,22-Math.abs(i)*2,1,'#d7a768');
    roundRect(ctx,-21,-7,42,4,1,'#d18f54');
    ctx.restore();
  }},
  speakers: {w:1,h:1,solid:true,hitTest:cabinetHit(-28,28,-50,12),draw(ctx,x,y,prop) {
    const light = prop.on() ? '#93f9d0' : '#6e6056';
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#100c12a0';ctx.beginPath();ctx.ellipse(0,1,30,9,0,0,Math.PI*2);ctx.fill();
    ctx.transform(1,.16,0,1,-3,5);
    roundRect(ctx,-12,-25,25,24,2,'#3e2823');
    roundRect(ctx,-10,-22,20,13,1,'#c7ad85');
    roundRect(ctx,-9,-20,18,7,1,'#191f22');
    ctx.fillStyle=light;ctx.fillRect(-7,-18,14,2);
    for(const dx of [-18,18]){
      roundRect(ctx,dx-4,-50,18,45,2,'#4c271b');
      roundRect(ctx,dx-9,-46,18,46,2,'#a66134');
      roundRect(ctx,dx-7.5,-44,15,42,1,'#211e21');
      for (const [dy,r] of [[-35,4],[-18,7]]) {
        for(const [k,color] of [[1,'#c99f6a'],[.87,'#070c12'],[.69,'#454348'],[.35,'#141519']]){
          ctx.fillStyle=color;ctx.beginPath();ctx.arc(dx,dy,r*k,0,2*Math.PI);ctx.fill();
        }
      }
      ctx.fillStyle=light;ctx.fillRect(dx-2,-7,4,1.5);
    }
    ctx.restore();
  }},
  dartboard: {w:1,h:2,solid:true,draw(ctx,x,y){
    faceU(ctx,x,y,0,.5,68,()=>{
      ctx.scale(.68,.68);
      roundRect(ctx,-39,-45,78,99,6,'#271710');
      roundRect(ctx,-37,-43,74,94,5,'#975b32');
      roundRect(ctx,-35,-41,70,89,4,'#423029');
      ctx.save();ctx.shadowBlur=10;ctx.shadowColor='#ffe49a';
      roundRect(ctx,-30,-42,60,3,1,'#ffda84');ctx.restore();
      goldPlaque(ctx,0,40,56,13,'D A R T S',8);
      ctx.scale(.166,.166);drawDartboard(ctx);
    });
  }},
  widgetboard:{w:2,h:1,solid:true,
    hitTest(renderer,prop,mx,my) {
      const at=renderer.worldToScreen(prop.x,prop.y);
      const u=(mx-at.x)/renderer.viewScale-14;
      const v=(my-at.y)/renderer.viewScale-.25*u+78;
      return Math.abs(u)<=60 && Math.abs(v)<=34;
    },
    draw(ctx,x,y) {
      for(const u of [-.3,1.2]) {
        box(ctx,x,y,u,-.23,.17,.58,4,'#452e1f');
        box(ctx,x,y,u,0,.1,.1,80,'#bd9157',4);
      }
      ctx.save();
      ctx.transform(1,.25,0,1,x+14,y-78);
      goldPlaque(ctx,0,0,120,66,['Widget, Inc.','In-house counsel','Preview'],14);
      ctx.restore();
    },
  },
  freight:{w:1,h:1,solid:true,draw(ctx,x,y){
    box(ctx,x,y,-.42,-.42,.84,.84,25,'#c18349');
    for (const u of [-.29,.21]) {
      box(ctx,x,y,u,-.43,.07,.86,1,'#4b3324',25);
      face(ctx,x,y,u,.42,25,()=>roundRect(ctx,0,0,2,25,0,'#4b3324'));
    }
    face(ctx,x,y,-.17,.43,20,()=>roundRect(ctx,0,0,9,7,1,'#ffe4af'));
  }},
  dispatchcounter:{w:3,h:1,solid:true,
    hitTest(renderer,prop,mx,my){
      // Measure from the front left foot along the sloping face, including the monitor.
      const pt=renderer.worldToScreen(prop.x-.45,prop.y+.45);
      const u=(mx-pt.x)/renderer.viewScale,v=(my-pt.y)/renderer.viewScale-u*.5;
      const top=u>=45&&u<=86 ? -98 : -40-Math.min(u,29);
      return u>=-2&&u<=123&&v>=top&&v<=2-Math.max(0,u-93);
    },
    draw(ctx,x,y,prop){
      credenza(ctx,x,y,-.45,-.45,2.9,.9,40,'#5e3522',3);
      monitor(ctx,x,y,.54,-.18,40);
      papers(ctx,x,y,1.7,.02,41);
      face(ctx,x,y,-.45,.46,20,()=>goldPlaque(ctx,46,0,84,29,prop.plate.split(' '),11.5));
    },
  },
  exhibits:{w:5,h:1,solid:true,noShadow:true,draw:drawScreen},
  hourswall: { w:1,h:10,solid:false,noShadow:true,backdrop:true,draw:drawHoursWall },
  chesterfield: { w:3,h:1,solid:true, draw(ctx,x,y){ leatherSofa(ctx,x+32,y+16,false); } },
  chesterfield_side: { w:1,h:3,solid:true, draw(ctx,x,y){ leatherSofa(ctx,x-32,y+16,true); } },
  mahogany:{w:1,h:2,solid:true,draw(ctx,x,y){
    for(const a of [-.32,.32])for(const b of [-.34,1.34]){
      box(ctx,x,y,a-.065,b-.065,.13,.13,15,'#4d2019');
      box(ctx,x,y,a-.07,b-.07,.14,.14,2,'#bc8853',2);
    }
    box(ctx,x,y,-.45,-.44,.9,1.88,4,'#55231a',14);
    box(ctx,x,y,-.49,-.48,.98,1.96,2,'#8b4930',18);
    box(ctx,x,y,-.45,-.44,.9,1.88,1,'#c99a65',20);
    box(ctx,x,y,-.43,-.42,.86,1.84,1,'#68291d',21);
    surface(ctx,x,y,-.41,-.4,22,()=>{
      for(let i=0;i<13;i++)stroke(ctx,[[i*2,0],[i*2+Math.sin(i),26],[i*2,57]],i%2?'#e8a77932':'#1c0a083b',.6);
      ctx.fillStyle='#251916';ctx.fillRect(6,7,17,21);
      ctx.fillStyle='#e8d3a2';ctx.fillRect(6,5,17,21);
      ctx.fillStyle='#2d4840';ctx.fillRect(6,4,17,20);
      ctx.strokeStyle='#ddb478';ctx.strokeRect(8,6,13,16);
    });
  }},
  lamptable: {w:1,h:1,solid:true,draw(ctx,x,y){
    table(ctx,x,y,1,1,'#794524',23);
    box(ctx,x,y,-.44,-.44,.88,.88,2,'#d8a666',27);
    box(ctx,x,y,-.42,-.42,.84,.84,2,'#573327',29);
    ctx.save();ctx.fillStyle='#cd9a57';
    ctx.beginPath();ctx.ellipse(x,y-32,8,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillRect(x-1.5,y-57,3,25);
    const glow=ctx.createRadialGradient(x,y-54,1,x,y-54,52);
    glow.addColorStop(0,'#ffd67ab3');glow.addColorStop(1,'#ffae3800');
    ctx.fillStyle=glow;ctx.fillRect(x-52,y-106,104,104);
    ctx.shadowBlur=10;ctx.shadowColor='#ffd993';
    ctx.fillStyle='#ffcd84';quad(ctx,x-8,y-71,x+8,y-71,x+14,y-53,x-14,y-53);
    for(let i=-3;i<=3;i++)stroke(ctx,[[x+i*2.25,y-71],[x+i*4,y-53]],'#ffebbd',1.6);
    ctx.fillStyle='#fff5d2';ctx.beginPath();ctx.ellipse(x,y-53,14,3,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }},
  archive: { w:1,h:2,solid:true, draw(ctx,x,y,prop){
    box(ctx,x,y,-.46,-.45,.84,1.9,78,'#532f20');
    for(let row=0;row<5;row++){
      for(let i=0;i<15;i++){
        const n=i*23+row*5;
        box(ctx,x,y,.31,-.36+i*.115,.1,.102,9+n%5,
          ['#bb6244','#213b34','#a78047','#57272b','#68503a','#2b333e','#937359'][n%7],5+row*14);
      }
      box(ctx,x,y,.23,-.43,.21,1.86,2,'#bb8850',3+row*14);
    }
    box(ctx,x,y,-.5,-.5,1,2,4,'#845137',78);
    box(ctx,x,y,-.45,-.43,.9,1.86,1,'#e3b268',82);
    faceU(ctx,x,y,.48,.5,65,()=>goldPlaque(ctx,0,0,59,16,prop.interact.label,9));
  }},
  study: {w:4,h:9,solid:true, draw(ctx,x,y){
    table(ctx,x,y,2,5,'#66341f',35);
    for (let i=0;i<=4;i++){
      papers(ctx,x,y,i%2?.83:-.19,i-.25,39);
      const a=p(x,y,.5,i);
      ellipse(ctx,a.x,a.y-40,7,3,'#d19745');
      stroke(ctx,[[a.x,a.y-40],[a.x,a.y-60]],'#e5b45d',2);
      lightPool(ctx,a.x,a.y-58,24,'#ffb743');
      ellipse(ctx,a.x,a.y-60,11,5,'#184c3c');
      ellipse(ctx,a.x,a.y-58,11,2,'#ffe490');
      ellipse(ctx,a.x-2,a.y-62,6,1,'#69a576');
    }
  }},
  catalogue: {w:3,h:2,solid:true,draw(ctx,x,y,prop,t){
    y+=16;plinth(ctx,x,y,39);plinth(ctx,x,y-13,30);
    stroke(ctx,[[x,y-24],[x,y-57]],'#e5b55f',4);
    lightPool(ctx,x,y-61,36,'#ffa644');
    ctx.save();ctx.translate(x,y-61);ctx.rotate(-.35);
    ellipse(ctx,0,0,22,22,'#ffd491',2);
    ellipse(ctx,0,0,22,7,'#c48338',2);
    ellipse(ctx,0,0,3+15*Math.abs(Math.cos(t*.45)),22,'#ffe2a7',1.4);
    ellipse(ctx,0,0,5,5,'#ffecb7');ctx.restore();
  }},
  pearl: {w:3,h:3,solid:true,draw(ctx,x,y){
    y+=32;
    for(let i=0;i<3;i++) plinth(ctx,x,y-i*10,61-i*7);
    lightPool(ctx,x,y-71,81,'#ffc876');
    const g=ctx.createRadialGradient(x-17,y-100,3,x,y-80,51);
    g.addColorStop(0,'#fffcea');g.addColorStop(.64,'#fbe4c5');g.addColorStop(1,'#b0835f');
    ellipse(ctx,x,y-80,48,48,g);
    for (const rad of [18,37,47]) ellipse(ctx,x,y-80,rad,48,'#6a371829',.8);
    for (let i=-3;i<=3;i++) {
      const r=Math.sqrt(48**2-(i*11)**2);
      ellipse(ctx,x,y-80+i*11,r,r*.15,'#b98a5a78',.9);
    }
    ellipse(ctx,x,y-120,20,4,'#ffe7b1',1.4);
  }},
  discovery: {w:2,h:1,solid:true,draw(ctx,x,y,prop,t){
    box(ctx,x,y,-.4,-.3,1.8,.6,4,'#4d5a5d');
    box(ctx,x,y,-.36,-.21,1.72,.42,27,'#354144',4);
    face(ctx,x,y,-.36,.22,16,()=>goldPlaque(ctx,27.5,0,62,17,prop.plate||'Discovery',10));
    box(ctx,x,y,-.46,-.36,1.92,.72,2,'#76ebc2',29);
    box(ctx,x,y,-.5,-.4,2,.8,4,'#273233',31);
    surface(ctx,x,y,.12,-.06,35,()=>{
      ctx.fillStyle='#0f201c';ctx.fillRect(0,0,27,11);
      ctx.fillStyle='#81d2bf';
      for (let i=0;i<3;i++) for (let j=0;j<9;j++) ctx.fillRect(2+j*2.7,2+i*3,1.6,1);
    });
    face(ctx,x,y,-.45,-.28,38,()=>{
      ctx.fillStyle='#08191dec';ctx.fillRect(0,-34,60,34);
      ctx.strokeStyle='#7dfcce';ctx.lineWidth=1;ctx.strokeRect(0,-34,60,34);
      if(prop.interact?.action==='lq_plugins'){
        // Three linked cards, one per launch plugin.
        for(let i=0;i<3;i++){
          ctx.fillStyle='#11332c';ctx.fillRect(5+5*i,-28+4*i,14,14);
          ctx.strokeRect(5+5*i,-28+4*i,14,14);
        }
        ctx.fillStyle='#b5ffe4';ctx.fillRect(19,-14,6,2);ctx.fillRect(21,-16,2,6);
      }else{
        ellipse(ctx,17,-17,12,12,'#5be7b4',1);
        ellipse(ctx,17,-17,12,4,'#5be7b4',.6);
        ellipse(ctx,17,-17,6+4*Math.sin(t),12,'#5be7b4',.6);
      }
      for (let i=0;i<6;i++) {
        ctx.fillStyle=i===0?'#bbffd9':'#43c99e';ctx.fillRect(34,-28+4*i,i===0?15:18-6*Math.sin(i*5+t),1.1);
      }
    });
  }},
  lq_console: {w:3,h:1,solid:true,draw(ctx,x,y){
    box(ctx,x,y,-.42,-.4,2.84,.81,1.4,'#72ffd0',3);
    box(ctx,x,y,-.4,-.39,2.8,.78,24,'#354948',4.4);
    box(ctx,x,y,-.42,-.4,2.84,.81,1.4,'#72ffd0',28);
    box(ctx,x,y,-.5,-.48,3,.96,3,'#303a3c',30);
    face(ctx,x,y,-.32,.41,16,()=>goldPlaque(ctx,42,0,76,17,'Ask LQ-AI',11));
    for(const i of [0,1,2]) surface(ctx,x,y,i-.23,-.25,34,()=>{
      ctx.fillStyle='#060f18';ctx.fillRect(0,0,17,13);
      ctx.fillStyle='#63fabe';for(let j=0;j<4;j++)ctx.fillRect(2,2+2*j,12-j,1);
    });
  }},
  committee:{w:1,h:1,solid:false,noShadow:true,draw:projectionGuest},
  hologram: {w:3,h:3,solid:true,draw(ctx,x,y,prop,t){
    y+=32;plinth(ctx,x,y,62,true);plinth(ctx,x,y-14,49,true);
    lightPool(ctx,x,y-40,88,'#23feac');
    const cy=y-114+Math.sin(t*1.5)*2;
    const g=ctx.createRadialGradient(x-25,cy-32,2,x,cy,70);
    g.addColorStop(0,'#176456ed');g.addColorStop(.82,'#072c2df5');g.addColorStop(1,'#7bffd9');
    ellipse(ctx,x,cy,69,69,g);
    for(let i=0;i<9;i++){
      const a=(i-4)*.34;
      ellipse(ctx,x,cy+68*Math.sin(a),68*Math.cos(a),4*Math.cos(a),'#67ffc649',.9);
      ellipse(ctx,x,cy,68*Math.abs(Math.sin(a+.13)),68,'#60ffc03b',.7);
    }
    // A rotating point cloud on a sphere. Draw the facing hemisphere only.
    for(const point of earthDots){
      const angle=point.lon+t*.14;
      if(Math.cos(angle)<0) continue;
      ctx.fillStyle=point.city?'#edfff5':'#72ffc9';
      ctx.fillRect(x+point.r*Math.sin(angle),cy-point.y,point.city?2.5:1.4,point.city?2.5:1.4);
    }
    ellipse(ctx,x,cy,69,69,'#86ffcb',1.4);
    ctx.save();ctx.translate(x,cy);ctx.rotate(-.32);ellipse(ctx,0,0,86,17,'#aaffddba',.85);
    lightPool(ctx,86*Math.sin(t*.6),17*Math.cos(t*.6),8,'#8effdc');ctx.restore();
  }},
  grillpass: {
    w: 3, h: 1, solid: true,
    draw(ctx, ox, oy) {
      credenza(ctx, ox, oy, -.48, -.46, 2.96, .85, 33, '#523329', 4);
      box(ctx, ox, oy, -.5, -.46, 3, .9, 3, '#b99565', 33);
      box(ctx, ox, oy, -.47, -.42, 2.92, .13, 34, '#493026', 36);
      face(ctx, ox, oy, -.4, -.28, 38, () => {
        goldPlaque(ctx,43,-13,86,23,'Kitchen  ·  Service',9);
      });
      for (const u of [0, .85, 1.7]) {
        const at = p(ox,oy,u,.04);
        for (let i=0;i<3;i++) {
          ctx.fillStyle=i===2?'#f9eee0':'#aca498';
          ctx.beginPath(); ctx.ellipse(at.x,at.y-37-i*1.5,9,3,0,0,Math.PI*2); ctx.fill();
        }
      }
    },
  },
  grillseat: {
    w: 1, h: 1, solid: false,
    draw(ctx, ox, oy) {
      for(const a of [-.3,.26])for(const b of [-.29,.23])box(ctx,ox,oy,a,b,.08,.08,14,'#522c1f');
      box(ctx,ox,oy,-.4,-.38,.8,.75,5,'#603522',13);
      box(ctx,ox,oy,-.38,-.37,.76,.7,4,'#497f68',18);
      for(const a of [-.38,.29])box(ctx,ox,oy,a,.26,.09,.09,27,'#71402a',17);
      box(ctx,ox,oy,-.37,.27,.74,.1,16,'#285043',28);
      box(ctx,ox,oy,-.4,.25,.8,.13,2,'#a66239',44);
      face(ctx,ox,oy,-.32,.38,29,()=>{
        ctx.strokeStyle='#70967a';ctx.lineWidth=.65;ctx.strokeRect(1,-13,18,12);
      });
    },
  },
  grilltable: {
    w: 2, h: 1, solid: true,
    draw(ctx,x,y,prop) {
      for(const u of [0,1])box(ctx,x,y,u-.14,-.16,.28,.32,29,'#503022');
      box(ctx,x,y,-.56,-.53,2.12,1.06,5,'#93522d',27);
      box(ctx,x,y,-.58,-.55,2.16,1.1,2,'#fcf0d6',32);
      box(ctx,x,y,-.57,-.44,2.14,.21,.5,'#437b66',34);
      for(const i of [0,1]){
        const at=p(x,y,i,.11), meal=prop.plates?.[i];
        ellipse(ctx,at.x,at.y-35,13,6.5,'#bc9b67');
        ellipse(ctx,at.x,at.y-36,12,5.8,'#fffcf3');
        ellipse(ctx,at.x,at.y-36,9,4.5,'#ede3cb');
        if(meal==='juice'){
          ctx.fillStyle='#5d983a';ctx.fillRect(at.x-5,at.y-52,10,16);
          ellipse(ctx,at.x,at.y-52,5,2,'#cdea8b');
          stroke(ctx,[[at.x,at.y-51],[at.x+3,at.y-60],[at.x+6,at.y-61]],'#eee4be',1.5);
        }else if(meal){
          const colors=meal==='tart'?['#eea138','#fbd986','#ffeed4']:meal==='tacos'?['#e4a04f','#528b32','#b03a1b']:['#78a44e','#e67d36','#f2da9b'];
          for(let j=0;j<14;j++)ellipse(ctx,at.x+Math.cos(j*2.4)*Math.sqrt(j)*2,at.y-38+Math.sin(j*2.4)*Math.sqrt(j),2,1.3,colors[j%3]);
        }
      }
      const lamp=p(x,y,.48,-.34);
      ctx.fillStyle='#bd9049';ctx.fillRect(lamp.x-1,lamp.y-51,2,17);
      ellipse(ctx,lamp.x,lamp.y-51,6,5,'#ffe7a8');glow(ctx,lamp.x,lamp.y-51,12,'255,196,93',.55);
    },
  },
  jurypartition: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy) {
      box(ctx, ox, oy, -.18, -.5, .18, 1, 26, '#8c6447');
      box(ctx, ox, oy, -.21, -.5, .24, 1, 3, '#ab8761', 26);
    },
  },
  districtwitnessbox: {
    w: 2, h: 2, solid: true,
    draw(ctx, ox, oy, prop) {
      const wood = '#98724e';
      box(ctx, ox, oy, -.43, -.43, 1.85, 1.85, 5, '#b29370');
      box(ctx, ox, oy, -.43, -.43, 1.85, .13, 36, wood, 5);
      box(ctx, ox, oy, 1.28, -.32, .14, 1.65, 35, wood, 5);
      const chair = p(ox, oy, .55, .1);
      PROPS.clientchair.draw(ctx, chair.x, chair.y - 4, { facing: 'n' });
      prop?.trial?.witness?.draw(ctx,chair.x,chair.y-5,0);
      box(ctx, ox, oy, -.43, 1.21, 1.85, .2, 27, wood, 5);
      box(ctx, ox, oy, -.46, 1.18, 1.91, .26, 3, '#c8a277', 32);
      face(ctx, ox, oy, -.41, 1.42, 22, () => {
        goldPlaque(ctx,28,0,48,11,'WITNESS BOX',6);
      });
    },
  },
  districtbench: {
    w: 5, h: 2, solid: true,
    draw(ctx, ox, oy, prop, t) {
      box(ctx, ox, oy, -.45, -.45, 4.9, 1.9, 8, '#8a654a');
      const chair = p(ox, oy, 2, -.05);
      const judge=prop?.trial?.judge;
      if(judge?.actor) judge.actor.draw(ctx,chair.x,chair.y-8,t);
      else if(judge) drawRobotJustice(ctx,chair.x,chair.y-8,judge.surname,{seated:true});
      else drawJudgeChair(ctx,chair.x,chair.y-8);
      box(ctx, ox, oy, -.4, .4, 4.8, .68, 42, '#7c533b', 8);
      box(ctx, ox, oy, -.43, .37, 4.86, .74, 4, '#a9845c', 50);
      face(ctx, ox, oy, -.4, 1.08, 8, () => {
        for (let i = 0; i < 5; i++) {
          ctx.strokeStyle = '#b18a66'; ctx.strokeRect(3 + 30 * i, -36, 26, 30);
          ctx.strokeStyle = '#604332'; ctx.strokeRect(5 + 30 * i, -34, 22, 26);
        }
        goldPlaque(ctx,76,-29,72,12,judge ? judge.surname.toUpperCase() : 'SELECT JUDGE',7);
      });
    },
  },
  scoreboard: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      // A framed chalkboard hung on the back wall above a narrow ledge table.
      // `prop.board === 'depo'` shows the deposition board instead of billable hours.
      const depo=prop.board==='depo';
      face(ctx,ox,oy,-.38,WALL_V,0,()=>{
        if(depo)ctx.scale(.82,1); // End at the elevator jamb.
        frame(ctx,2,-74,54,40,2.4,'#8a6a3e');
        bands(ctx,2,-74,54,40,'#24443a',-.06);
        ctx.fillStyle='#ffffff0d';for(const [x,y] of [[8,-66],[34,-48],[44,-62]])ctx.fillRect(x,y,9,1);
        ctx.fillStyle='#e4cf94';ctx.font='bold 5px Georgia';ctx.textAlign='center';ctx.fillText(depo?'DEPOSITIONS':'BILLABLE HOURS',29,-66);
        ctx.font='3.3px Verdana';ctx.fillStyle='#c8b98d';ctx.fillText(prop.title||(depo?'OBJECTIONS CAUGHT':'HALL OF FAME'),29,-61);
        stroke(ctx,[[10,-58.5],[48,-58.5]],'#c8b98d66',.5);ctx.textAlign='left';
        const entries=(prop.entries || []).slice(0,3);
        if (!entries.length) { ctx.font='3px Verdana';ctx.fillStyle='#afc0a3';ctx.fillText(depo?'NO CALLS ON THE RECORD':'NO COMPLETED RUNS',depo?8:12,-47); }
        entries.forEach((entry,i)=>{ctx.fillStyle='#e8e3d3';ctx.font='3.4px Verdana';ctx.fillText(`${i+1}  ${entry.name.slice(0,11)}`,6,-52+i*6.5);
          if (depo) { ctx.fillText(`${entry.points} pts`,42,-52+i*6.5); return; }
          const minutes=Math.floor(entry.billableMs/60000);ctx.fillText(minutes>=60?`${Math.floor(minutes/60)}h${String(minutes%60).padStart(2,'0')}`:`${minutes}m`,44,-52+i*6.5);});
        roundRect(ctx,4,-35.4,50,1.6,.5,'#6b5233');roundRect(ctx,12,-36.6,5,1.2,.4,'#ece6d6');
        for(const x of [10,48]){ctx.fillStyle=PAL.brass;ctx.fillRect(x,-77.5,1,3.5);}
      });
      table(ctx,ox,oy,depo?1.65:2,.55,'#5a412f',24);
      papers(ctx,ox,oy,.6,-.3,29);
    },
  },
  sidebarcounter: {
    w: 5, h: 1, solid: true,
    draw(ctx, ox, oy) {
      box(ctx, ox, oy, -.4, -.35, 4.8, .8, 32, '#684834');
      box(ctx, ox, oy, -.48, -.43, 4.96, .96, 4, '#c7bda2', 32);
      face(ctx,ox,oy,-.4,.45,0,()=>{
        for(let x=3;x<145;x+=30){ctx.strokeStyle='#b3905a';ctx.lineWidth=1;ctx.strokeRect(x,-28,24,22);ctx.strokeStyle='#48362b';ctx.strokeRect(x+2,-26,20,18);}
        stroke(ctx,[[0,-6],[153,-6]],'#c0a26e',2);
      });
      surface(ctx,ox,oy,-.4,-.35,37,()=>{for(let x=0;x<140;x+=28)stroke(ctx,[[x,0],[x+8,8],[x+24,13]],'#ffffff35',.7);});
      // Brass foot rail on short standoffs along the customer side.
      for (const u of [-.2, 1.1, 2.4, 3.7]) box(ctx, ox, oy, u, .46, .05, .08, 8, PAL.brass);
      box(ctx, ox, oy, -.3, .52, 4.5, .04, 2.5, PAL.brassLight, 7);
      // Tumblers and coasters resting on the bar top.
      for (const [u, tint] of [[.3,'#b8692e'], [1.5,'#e7e3d5'], [2.7,'#8f2c38'], [3.7,'#b8692e']]) {
        surface(ctx,ox,oy,u-.1,.05,37,()=>roundRect(ctx,0,0,8,8,1,'#2c4a3f'));
        const c = p(ox, oy, u, .17);
        ctx.fillStyle = '#d8e2e0aa'; ctx.fillRect(c.x - 3, c.y - 45, 6, 8);
        ctx.fillStyle = tint; ctx.fillRect(c.x - 3, c.y - 41, 6, 4);
        ctx.fillStyle = '#ffffff99'; ctx.fillRect(c.x - 2.4, c.y - 44.5, 1, 6);
        ctx.strokeStyle = '#e9efee'; ctx.lineWidth = .6; ctx.beginPath(); ctx.ellipse(c.x, c.y - 45, 3, 1.2, 0, 0, Math.PI*2); ctx.stroke();
      }
    },
  },
  sidebarback: {
    w: 4, h: 1, solid: true,
    draw(ctx, ox, oy) {
      // Mirrored back bar: base cabinets, two lit shelves and a sign on the wall.
      face(ctx,ox,oy,-.4,WALL_V,0,()=>{
        frame(ctx,0,-74,121,42,2,'#6b4c33');
        bands(ctx,0,-74,121,42,'#4f6d66',-.1);
        for(const x of [18,62,96])stroke(ctx,[[x,-74],[x+14,-32]],'#ffffff18',3);
        // shelves with bottles
        const colors=['#79854b','#8d6251','#b48b43','#3d5a73','#a4472f','#d9c8a0'];
        for(const [base,seed] of [[-50,0],[-35,3]]){
          for(let i=0;i<14;i++)bottle(ctx,4+i*8.3,base,colors[(i+seed)%colors.length],10+((i*5+seed)%4));
          roundRect(ctx,1,base,119,2,0,'#c4a874');ctx.fillStyle='#4a3626';ctx.fillRect(1,base+2,119,1);
          ctx.fillStyle='#f6dc9a22';ctx.fillRect(1,base-14,119,14);
        }
      });
      credenza(ctx,ox,oy,-.4,-.48,3.85,.42,30,'#3b2a20',5);
      surface(ctx,ox,oy,.2,-.44,31,()=>{roundRect(ctx,0,0,10,8,1,'#c9c3b2');roundRect(ctx,1.5,1.5,7,5,1,'#8f8a7b');});
      const s=p(ox,oy,2.6,-.28);ctx.fillStyle='#b9c4c4';ctx.fillRect(s.x-2,s.y-44,4,12);ctx.fillStyle='#7d8a8a';ctx.fillRect(s.x-2,s.y-36,4,1.5);
    },
  },
  barstool: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy) {
      box(ctx, ox, oy, -.06, -.06, .12, .12, 20, '#5e5747');
      const c = p(ox, oy, 0, 0);
      ctx.fillStyle = '#86765a'; ctx.beginPath(); ctx.ellipse(c.x,c.y-3,10,4,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#61383b'; ctx.beginPath(); ctx.ellipse(c.x,c.y-23,13,6,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#c4a263'; ctx.lineWidth = 1; ctx.stroke();
    },
  },
  // ---- Justice Square -----------------------------------------------------
  // Tiered park fountain with a rippling basin and falling jets.
  fountain: {
    w: 2, h: 2, solid: true,
    draw(ctx, ox, oy, prop, t = 0) {
      const c = p(ox, oy, 0.5, 0.5);
      const ring = (ry, rx, z, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(c.x, c.y - z, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
      ring(27, 54, 0, '#6f6a61'); ctx.fillStyle = '#8d877c'; ctx.fillRect(c.x - 54, c.y - 10, 108, 10);
      ring(27, 54, 10, '#b3ac9f'); ring(23, 47, 10, '#8d877c');
      const water = ctx.createRadialGradient(c.x - 12, c.y - 16, 4, c.x, c.y - 9, 48);
      water.addColorStop(0, '#9fd0e0'); water.addColorStop(1, '#3f7f9c');
      ctx.fillStyle = water; ctx.beginPath(); ctx.ellipse(c.x, c.y - 9, 45, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(c.x, c.y - 9, 10 + k * 34, 5 + k * 17, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // Pedestal, upper bowl and finial.
      box(ctx, ox, oy, 0.36, 0.36, 0.28, 0.28, 30, '#c9c2b4', 8);
      ring(8, 17, 38, '#8d877c'); ring(6.5, 14, 39, '#7fbdd2');
      box(ctx, ox, oy, 0.44, 0.44, 0.12, 0.12, 14, '#c9c2b4', 40);
      ball(ctx, c.x, c.y - 58, 3.4, PAL.brass);
      // Jets arcing from the bowl into the basin.
      ctx.strokeStyle = 'rgba(220,244,255,0.75)'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.3, ex = c.x + Math.cos(a) * 30, ey = c.y - 9 + Math.sin(a) * 15;
        ctx.setLineDash([3, 3]); ctx.lineDashOffset = -t * 22;
        ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * 12, c.y - 40 + Math.sin(a) * 5); ctx.quadraticCurveTo((c.x + ex) / 2 + Math.cos(a) * 8, c.y - 46, ex, ey); ctx.stroke();
      }
      ctx.setLineDash([]);
    },
  },
  noticeboard: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy) {
      box(ctx, ox, oy, -0.4, -0.15, 0.18, 0.3, 42, PAL.woodDark);
      box(ctx, ox, oy, 1.25, -0.15, 0.18, 0.3, 42, PAL.woodDark);
      box(ctx, ox, oy, -0.45, -0.1, 1.9, 0.22, 30, PAL.wood, 16);
      // pinned notices
      const a = p(ox, oy, 0.5, 0);
      ctx.fillStyle = PAL.parchment;
      ctx.fillRect(a.x - 34, a.y - 40, 12, 15);
      ctx.fillRect(a.x - 14, a.y - 36, 13, 16);
      ctx.fillRect(a.x + 8, a.y - 44, 12, 14);
      ctx.fillRect(a.x + 26, a.y - 38, 11, 15);
      ctx.fillStyle = PAL.brass;
      ctx.fillRect(a.x - 30, a.y - 41, 3, 3); ctx.fillRect(a.x - 9, a.y - 37, 3, 3);
      ctx.fillRect(a.x + 12, a.y - 45, 3, 3); ctx.fillRect(a.x + 30, a.y - 39, 3, 3);
    },
  },
  // `facing:'n'` puts the backrest on the camera side so the seat opens toward
  // the back wall (benches facing the judge, chairs facing a desk).
  bench: {
    w:2,h:1,solid:true,
    // On the public side of the brass rail the bench back is nearer the
    // camera than its occupants. Draw it after the seated figures.
    drawBack(ctx,ox,oy) {
      box(ctx,ox,oy,-.43,.29,1.95,.1,31,'#775435',9);
      for(const z of [24,34])box(ctx,ox,oy,-.43,.29,1.95,.12,8,'#a07b52',z);
      for(const u of [-.42,1.40])box(ctx,ox,oy,u,.27,.1,.15,43,'#6b4c34');
      face(ctx,ox,oy,-.38,.42,0,()=>{for(const y of [-27,-37])stroke(ctx,[[2,y],[55,y]],'#dfc18a44',.7);});
    },
    draw(ctx,ox,oy,prop) {
      const n=prop?.facing==='n';
      for(const u of [-.3,1.2])box(ctx,ox,oy,u,-.12,.12,.5,17,'#594531');
      box(ctx,ox,oy,-.4,-.24,1.85,.62,5,'#94704a',17);
      for(const z of [24,34])box(ctx,ox,oy,-.4,n?.26:-.29,1.85,.12,8,'#a07b52',z);
      for(const u of [-.39,1.34])box(ctx,ox,oy,u,n?.24:-.3,.1,.15,43,'#6b4c34');
      face(ctx,ox,oy,-.38,n?.38:-.17,0,()=>{for(const y of [-27,-37])stroke(ctx,[[2,y],[55,y]],'#dfc18a44',.7);});
      if (prop?.section) face(ctx, ox, oy, -.38, .39, 36, () => {
        goldPlaque(ctx,28.5,0,49,8,prop.section,5.4);
      });
    },
  },
  // The same bench turned to run north–south along a side wall. `facing: 'e'`
  // (the default) puts the backrest on the west edge, against the x = 0 wall,
  // so the seat faces east; 'w' mirrors it.
  benchv: {
    w:1,h:2,solid:true,
    draw(ctx,ox,oy,prop) {
      const w=prop?.facing==='w', bu=w?.26:-.29;
      for(const v of [-.3,1.2])box(ctx,ox,oy,-.12,v,.5,.12,17,'#594531');
      box(ctx,ox,oy,-.24,-.4,.62,1.85,5,'#94704a',17);
      for(const z of [24,34])box(ctx,ox,oy,bu,-.4,.12,1.85,8,'#a07b52',z);
      for(const v of [-.39,1.34])box(ctx,ox,oy,w?.24:-.3,v,.15,.1,43,'#6b4c34');
      faceU(ctx,ox,oy,bu+.12,1.45,0,()=>{for(const y of [-27,-37])stroke(ctx,[[2,y],[57,y]],'#dfc18a44',.7);});
    },
  },
  // Cast-iron gas-style lamp with a warm halo and a pool of light on the ground.
  lamppost: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      const c = p(ox, oy, 0, 0);
      const flick = 0.9 + Math.sin(t * 5 + ox * 0.1) * 0.05;
      ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1, 0.5);
      const pool = ctx.createRadialGradient(0, 0, 4, 0, 0, 78);
      pool.addColorStop(0, `rgba(255,214,140,${0.3 * flick})`); pool.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      box(ctx, ox, oy, -0.16, -0.16, 0.32, 0.32, 5, '#23262b');
      box(ctx, ox, oy, -0.09, -0.09, 0.18, 0.18, 9, '#2b2f35', 5);
      box(ctx, ox, oy, -0.045, -0.045, 0.09, 0.09, 52, '#2b2f35', 14);
      stroke(ctx, [[c.x - 8, c.y - 60], [c.x + 8, c.y - 60]], '#2b2f35', 1.6);
      glow(ctx, c.x, c.y - 74, 34, '255,214,140', 0.34 * flick);
      // Lantern: four glass panes under a little iron roof.
      ctx.fillStyle = `rgba(255,232,170,${flick})`;
      ctx.beginPath(); ctx.moveTo(c.x - 5, c.y - 66); ctx.lineTo(c.x + 5, c.y - 66); ctx.lineTo(c.x + 6.5, c.y - 80); ctx.lineTo(c.x - 6.5, c.y - 80); ctx.closePath(); ctx.fill();
      stroke(ctx, [[c.x, c.y - 66], [c.x, c.y - 80]], '#2b2f35', 0.8);
      ctx.fillStyle = '#1d2025'; ctx.beginPath(); ctx.moveTo(c.x - 8, c.y - 80); ctx.lineTo(c.x + 8, c.y - 80); ctx.lineTo(c.x, c.y - 89); ctx.closePath(); ctx.fill();
      ctx.fillRect(c.x - 0.7, c.y - 93, 1.4, 5);
    },
  },
  tree: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t = 0) {
      const c = p(ox, oy, 0, 0), seed = ((prop?.x || 0) * 7 + (prop?.y || 0) * 13) % 5;
      const sway = Math.sin(t * 0.9 + seed) * 1.2;
      // Olive, red maple, cypress, ginkgo, eucalyptus and willow alternate
      // with the original broadleaf. Each trunk stays on the walk grid.
      const species=prop.species??(prop.x+3*prop.y)%7;
      const grove=species===6?null:texture('arboretum');
      if(grove){
        const w=grove.width/3,h=grove.height/2;
        const size=[107,111,148,120,129,131][species];
        ctx.drawImage(grove,(species%3)*w,Math.floor(species/3)*h,w,h,c.x-size/2,c.y-size*.966,size,size);
        return;
      }
      const leaves = texture('canopy');
      if (leaves) {
        const height = 118 + 6*seed;
        const width = height*leaves.width/leaves.height;
        ctx.save();
        ctx.translate(c.x,c.y);
        ctx.scale(seed%2?-1:1,1);
        ctx.drawImage(leaves,-width*.5,-height*.945,width,height);
        ctx.restore();
        return;
      }
      // Trunk with a fork.
      ctx.strokeStyle = '#4a3323'; ctx.lineCap = 'round';
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(c.x, c.y - 1); ctx.lineTo(c.x + sway * 0.3, c.y - 34); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(c.x, c.y - 24); ctx.lineTo(c.x - 11 + sway, c.y - 44); ctx.moveTo(c.x, c.y - 28); ctx.lineTo(c.x + 12 + sway, c.y - 46); ctx.stroke();
      ctx.strokeStyle = '#6b4c34'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(c.x - 1.6, c.y - 3); ctx.lineTo(c.x - 1.2 + sway * 0.3, c.y - 32); ctx.stroke();
      // Canopy: overlapping clumps, dark underneath, lit from the upper left.
      const greens = [['#2f5a3a', '#4f8a57'], ['#3a6b3f', '#6aa35f'], ['#2b5236', '#5b9560']][seed % 3];
      const clumps = [[0, -52, 21], [-15, -46, 15], [15, -47, 15], [-7, -64, 15], [9, -66, 14], [0, -74, 11]];
      for (const [dx, dy, r] of clumps) {
        const x = c.x + dx + sway, y = c.y + dy + (seed - 2);
        const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
        g.addColorStop(0, greens[1]); g.addColorStop(1, greens[0]);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    },
  },
  cropbed:{w:2,h:1,solid:true,draw:cropBed,hitTest:cropHit},
  fir:{w:1,h:1,solid:true,draw:fir},
  palm:{w:1,h:1,solid:true,draw(ctx,x,y,prop){
    if(!prop.potted)return beachPalm(ctx,x,y,prop);
    box(ctx,x,y,-.32,-.32,.64,.64,13,'#96562a');
    box(ctx,x,y,-.34,-.34,.68,.68,2,'#ffc781',13);
    box(ctx,x,y,-.28,-.28,.56,.56,.5,'#492012',15);
    beachPalm(ctx,x,y-15,prop);
  }},
  parasol:{w:1,h:1,solid:true,draw:parasol},
  basalt:{w:1,h:1,solid:true,draw(ctx,x,y,prop){
    if(prop.variant===5 && cutout(ctx,x,y,3,53))return;
    rock(ctx,x,y,prop);
  }},
  gardenisland: {w:2,h:2,solid:true,draw(ctx,x,y,prop,t) {
    const i=prop.variant;
    if (i>=4) {
      const trees=texture('orchard');
      if (!trees) return;
      const w=trees.width/2,h=trees.height/2;
      const size=[194,152,137][i-4];
      ctx.drawImage(trees,(i%2)*w+4,(i===6?h:0)+4,w-8,h-8,x-size/2,y+39-size,size,size);
      return;
    }
    const sheet=texture('conservatory');
    if (!sheet) return;
    const sw=sheet.width/2,sh=sheet.height/2;
    const size=[149,133,142,157][i];
    ctx.drawImage(sheet,sw*(i%2),sh*(i>>1),sw,sh,x-size/2,y+16-size*(i<2?.678:.752),size,size);
    // Small petals drift across the red and pink canopies.
    if (i===0 || i===3) {
      for(let k=0;k<7;k++) {
        const phase=(t*.24+k*.39)%1;
        ctx.fillStyle=i===0?'#ffe6e0aa':'#ffc377bb';
        ctx.beginPath();ctx.ellipse(x+Math.sin(k*17)*44+phase*24,y-74+phase*93,1.9,1,t+k,0,Math.PI*2);ctx.fill();
      }
    }
  }},
  vegetables:{w:2,h:1,solid:true,draw(ctx,x,y) {
    const sheet=texture('orchard');
    if (!sheet) return;
    const w=sheet.width/2,h=sheet.height/2;
    ctx.drawImage(sheet,w+4,h+4,w-8,h-8,x-30,y-50,92,77);
  }},
  perennials: {w:2,h:1,solid:true,draw(ctx,x,y,prop) {
    if((prop.x+prop.y)%3){
      PROPS.tropical.draw(ctx,x+8,y+5,{variant:prop.x%6,size:51});
      PROPS.tropical.draw(ctx,x+33,y+16,{variant:(prop.y+2)%6,size:36});
      return;
    }
    const bed=texture('gardenbed');
    if (bed) ctx.drawImage(bed,x-29,y-20,91,46);
  }},
  gardenlight: {w:1,h:1,solid:true,draw(ctx,x,y,prop,t) {
    box(ctx,x,y,-.19,-.19,.38,.38,5,'#635747');
    box(ctx,x,y,-.08,-.08,.16,.16,25,'#8a7250',4);
    ctx.save();ctx.shadowColor='#ffbf56';ctx.shadowBlur=12+Math.sin(t);
    box(ctx,x,y,-.15,-.15,.3,.3,11,'#ffe89d',26);
    ctx.restore();box(ctx,x,y,-.22,-.22,.44,.44,3,'#483d37',37);
  }},
  // A green news kiosk under a striped awning.
  newsstand: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      box(ctx, ox, oy, -0.4, -0.3, 1.8, 0.6, 30, '#2f5d4f');
      box(ctx, ox, oy, -0.46, -0.38, 1.92, 0.76, 3, '#24483d', 30);
      face(ctx, ox, oy, -0.4, 0.3, 0, () => {
        ctx.fillStyle = '#1f3f35'; ctx.fillRect(1, -28, 56, 26);
        for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f3e9d2' : '#dcd3bb'; ctx.fillRect(3 + i * 9, -25 + (i % 2) * 4, 7, 10); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(4 + i * 9, -23 + (i % 2) * 4, 5, 0.8); ctx.fillRect(4 + i * 9, -21 + (i % 2) * 4, 5, 0.8); }
        ctx.fillStyle = '#d9b656'; ctx.font = 'bold 3.5px Georgia'; ctx.textAlign = 'center'; ctx.fillText('JURIS NEWS', 29, -4); ctx.textAlign = 'start';
        for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#b3484f' : '#f3f0e4'; ctx.fillRect(i * 7.25, -36, 7.25, 7); }
      });
      const c = p(ox, oy, 0.5, 0.5);
      glow(ctx, c.x, c.y - 30, 26, '255,214,140', 0.16 + Math.sin(t * 2) * 0.02);
    },
  },
  // ---- Data Center ---------------------------------------------------------
  // A server cabinet full of blinking machines. `kind` is 'gpu' | 'storage' |
  // 'network'; `label` is the plate on top. LEDs blink from a per-rack seed.
  serverrack: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      const seed=(prop.x*7+prop.y*13), kind=prop.kind||'gpu';
      box(ctx,ox,oy,-.36,-.36,.72,.72,3,'#14181f');
      box(ctx,ox,oy,-.32,-.32,.64,.64,92,'#1e242d',3);
      box(ctx,ox,oy,-.34,-.34,.68,.68,2,'#2b323c',95);
      face(ctx,ox,oy,-.32,.32,3,()=>{
        ctx.fillStyle='#0d1116';ctx.fillRect(.8,-90,18.9,88);
        for(let i=0;i<12;i++){
          const y=-88+i*7;
          ctx.fillStyle=kind==='network'?'#2e2426':'#161b22';ctx.fillRect(1.4,y,17.7,5.6);
          if(kind==='gpu'){
            for(let k=0;k<6;k++){ctx.fillStyle='#2a3340';ctx.fillRect(2+k*2.2,y+1,1.2,3.6);}
            ctx.fillStyle=((seed+i*7+Math.floor(t*(4+i%3)))%4)?'#ff9a3c':'#4a3a2a';ctx.fillRect(14.6,y+2,1.4,1.4);
          } else if(kind==='storage'){
            for(let k=0;k<4;k++){ctx.fillStyle='#3a4250';ctx.fillRect(2+k*3.2,y+1.2,2.4,3.2);ctx.fillStyle=((seed+i+k+Math.floor(t*5))%7)?'#2c6f4a':'#7fe0a0';ctx.fillRect(2.6+k*3.2,y+3.6,1,.6);}
          } else {
            for(let k=0;k<8;k++){ctx.fillStyle=((seed+i*3+k+Math.floor(t*6))%5)?'#ffb547':'#3d3020';ctx.fillRect(2+k*1.7,y+2,1,1.6);}
          }
          ctx.fillStyle=((seed+i*7+Math.floor(t*(3+i%3)))%5)<3?'#5ad47a':'#1e3a2a';ctx.fillRect(16.6,y+1,1.1,1.1);
          ctx.fillStyle=((seed*3+i*11+Math.floor(t*(2+i%2)))%5)<2?'#7fb0ff':'#1e2a3a';ctx.fillRect(16.6,y+3.2,1.1,1.1);
        }
        goldPlaque(ctx,10.2,-94,18.5,4.5,prop.label||'RACK',2.6);
      });
      const c=p(ox,oy,0,.3);
      glow(ctx,c.x,c.y-30,22,kind==='network'?'255,180,80':'90,160,255',.08+.03*Math.sin(t*2+seed));
    },
  },
  // Computer room air conditioner: louvred front, a temperature readout and
  // faint arcs of air drifting down to the floor.
  crac: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      box(ctx,ox,oy,-.42,-.34,1.84,.68,3,'#2a3038');
      box(ctx,ox,oy,-.4,-.32,1.8,.64,76,'#4a5560',3);
      surface(ctx,ox,oy,-.4,-.32,79,()=>{ctx.fillStyle='#38424c';ctx.fillRect(4,3,49.6,14.5);for(let i=0;i<8;i++){ctx.fillStyle='#1f262d';ctx.fillRect(5,4+i*1.8,47.6,.8);}});
      face(ctx,ox,oy,-.4,.32,3,()=>{
        ctx.fillStyle='#3d4752';ctx.fillRect(1,-74,55.6,72);
        for(let y=-66;y<-24;y+=3){ctx.fillStyle='#2a3139';ctx.fillRect(4,y,49.6,1.4);ctx.fillStyle='#5b6773';ctx.fillRect(4,y+1.4,49.6,.6);}
        roundRect(ctx,20,-18,16,9,1,'#0f2a3a');ctx.fillStyle='#7fe0ff';ctx.font='bold 4px Verdana';ctx.textAlign='center';ctx.fillText('18°C',28,-11.5);ctx.textAlign='left';
        ctx.fillStyle='#9aa6b2';ctx.font='2.2px Verdana';ctx.fillText('CRAC',4,-69.5);
        const k=(t*20)%12;ctx.strokeStyle='rgba(140,200,255,0.25)';ctx.lineWidth=.8;
        for(let i=0;i<3;i++){const y=-22+((k+i*4)%12);ctx.beginPath();ctx.moveTo(8+i*16,y);ctx.quadraticCurveTo(14+i*16,y+3,20+i*16,y);ctx.stroke();}
      });
    },
  },
  // Power distribution unit: a narrow cabinet with A/B feed stripes and a load readout.
  pdu: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      box(ctx,ox,oy,-.24,-.32,.48,.64,3,'#1d2128');
      box(ctx,ox,oy,-.22,-.3,.44,.6,88,'#2a2f38',3);
      face(ctx,ox,oy,-.22,.3,3,()=>{
        ctx.fillStyle='#b3484f';ctx.fillRect(1,-84,2,80);ctx.fillStyle='#3a6fd0';ctx.fillRect(11,-84,2,80);
        for(let i=0;i<10;i++){ctx.fillStyle='#14181f';ctx.fillRect(4,-80+i*7.5,6,4);ctx.fillStyle=i%3?'#5ad47a':'#2a4a3a';ctx.fillRect(5,-79+i*7.5,1,1);}
        roundRect(ctx,2.5,-12,9,6,.6,'#0f2a1a');ctx.fillStyle='#7fe0a0';ctx.font='bold 2.4px Verdana';ctx.fillText(Math.floor(t)%2?'42.0 kW':'41.7 kW',3,-7.8);
        ctx.fillStyle='#9aa6b2';ctx.font='2px Verdana';ctx.fillText('PDU',4.5,-85.5);
      });
    },
  },
  // Battery cabinet: a battery icon whose top bar blinks while charged.
  ups: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      box(ctx,ox,oy,-.36,-.36,.72,.72,3,'#262c36');
      box(ctx,ox,oy,-.34,-.34,.68,.68,70,'#3a4150',3);
      face(ctx,ox,oy,-.34,.34,3,()=>{
        ctx.fillStyle='#2b313c';ctx.fillRect(1,-68,19.7,66);
        ctx.strokeStyle='#9aa6b2';ctx.lineWidth=.8;ctx.strokeRect(6,-52,9.7,22);ctx.fillStyle='#9aa6b2';ctx.fillRect(9,-54,3.7,2);
        for(let i=0;i<5;i++){const top=i===0;ctx.fillStyle=top&&Math.floor(t*2)%2?'#2b313c':'#5ad47a';ctx.fillRect(7.2,-50+i*4.2,7.3,3.2);}
        ctx.fillStyle='#d9e2ec';ctx.font='bold 3px Verdana';ctx.textAlign='center';ctx.fillText('UPS',10.8,-58);ctx.textAlign='left';
        ctx.fillStyle='#e0c43a';ctx.font='1.8px Verdana';ctx.fillText('480 V · DO NOT OPEN',2.5,-20);
      });
    },
  },
  // Clean-agent fire suppression: three red tanks on a manifold.
  suppression: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy) {
      box(ctx,ox,oy,-.38,-.3,.76,.6,3,'#2a2f38');
      for(const u of [-.3,-.07,.16]){box(ctx,ox,oy,u,-.1,.14,.14,54,'#b3202c',3);const c=p(ox,oy,u+.07,-.03);ball(ctx,c.x,c.y-60,2.6,'#8d9aa8');}
      const a=p(ox,oy,-.3,-.03),b=p(ox,oy,.3,-.03);
      stroke(ctx,[[a.x,a.y-64],[b.x,b.y-64]],'#8d9aa8',1.6);
      face(ctx,ox,oy,-.38,.3,3,()=>{roundRect(ctx,1,-14,22,8,.6,'#f3e9d2');ctx.fillStyle='#b3202c';ctx.font='bold 2px Verdana';ctx.fillText('CLEAN AGENT · NO WATER',1.6,-9.2);});
    },
  },
  // Cable tray and the water loop along the back wall (four tiles wide, not solid).
  wallservices: {
    w:4,h:1,solid:false,noShadow:true,
    draw(ctx,ox,oy,prop,t) {
      face(ctx,ox,oy,-.5,.5,0,()=>{
        const L=128;
        ctx.fillStyle='#55606c';ctx.fillRect(0,-70,L,6);
        ctx.strokeStyle='rgba(0,0,0,0.35)';ctx.lineWidth=.5;for(let x=0;x<L;x+=4){ctx.beginPath();ctx.moveTo(x,-70);ctx.lineTo(x+3,-64);ctx.stroke();}
        roundRect(ctx,0,-68.5,L,2,1,'#e0c43a');roundRect(ctx,0,-66,L,1.6,.8,'#3a6fd0');
        for(let x=10;x<L;x+=32){ctx.fillStyle='#2a3038';ctx.fillRect(x,-72,1.6,10);}
        roundRect(ctx,0,-50,L,4,2,'#3f7fd0');roundRect(ctx,0,-43,L,4,2,'#c0443a');
        for(let x=6;x<L;x+=26){ctx.fillStyle='#8a97a8';ctx.fillRect(x,-51,3,13);}
        const k=(t*18)%14;ctx.fillStyle='rgba(255,255,255,0.45)';
        for(let x=k;x<L;x+=14){ctx.beginPath();ctx.moveTo(x,-49.3);ctx.lineTo(x+3,-48);ctx.lineTo(x,-46.7);ctx.fill();}
        for(let x=L-k;x>0;x-=14){ctx.beginPath();ctx.moveTo(x,-42.3);ctx.lineTo(x-3,-41);ctx.lineTo(x,-39.7);ctx.fill();}
        ctx.fillStyle='#9aa6b2';ctx.font='1.8px Verdana';ctx.fillText(prop.kind==='pipes'?'CHW SUPPLY ▸ · ◂ RETURN':'FIBRE · COPPER · POWER',2,-54);
      });
    },
  },
  // The operations console: a dark desk with three terminals.
  consoledesk: {
    w:3,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      table(ctx,ox,oy,3,1,'#2b3038',31);
      for(const [u,i] of [[.2,0],[1.08,1],[1.96,2]])terminalMonitor(ctx,ox,oy,u,-.1,31,t,i);
      const c=p(ox,oy,1.1,.25);
      box(ctx,ox,oy,.6,.12,.9,.2,1.5,'#14181f',31);
      glow(ctx,c.x,c.y-40,30,'90,220,140',.08);
    },
  },
  // ---- Tailor --------------------------------------------------------------
  tierack: {
    w:1,h:1,solid:true,hitTest:cabinetHit(-29,29,-81,10),
    draw(ctx,x,y){
      box(ctx,x,y,-.28,-.63,.56,1.26,6,'#4f2212');
      box(ctx,x,y,-.26,-.61,.52,1.22,1.3,'#d49e5b',6);
      box(ctx,x,y,-.17,-.58,.34,1.16,61,'#431a13',7);
      faceU(ctx,x,y,.18,.58,7,()=>{
        roundRect(ctx,1,-60,35,59,1,'#1c1521');
        for(const dy of [-56,-22])stroke(ctx,[[1,dy],[36,dy]],'#ecbe73',1.4);
        for(const [i,tie] of ['#ce4054','#4995da','#e3a932','#47a484'].entries()){
          ctx.save();ctx.translate(5+i*9,-56);ctx.scale(1.55,1.8);ctx.translate(0,58);
          silk(ctx,{cut:i%2,fabric:i,tie});ctx.restore();
        }
        for(const [i,tie] of ['#af72c4','#ee6f61'].entries()){
          ctx.save();ctx.translate(10+i*17,-15);ctx.scale(1.5,1.5);ctx.translate(0,56);
          silk(ctx,{cut:2,fabric:i+1,tie});ctx.restore();
        }
      });
      box(ctx,x,y,-.23,-.63,.46,1.26,2,'#be843f',68);
      box(ctx,x,y,-.26,-.66,.52,1.32,3,'#85421b',70);
    },
  },
  hatstand: {
    w:1,h:1,solid:true,hitTest:cabinetHit(-30,30,-97,10),
    draw(ctx,x,y) {
      ctx.save();ctx.translate(x,y);
      const oak=ctx.createLinearGradient(-4,0,4,0);
      for(const [p,c] of [[0,'#3a160b'],[.38,'#c48244'],[.72,'#6c351b'],[1,'#361a0e']])oak.addColorStop(p,c);
      ellipse(ctx,0,0,19,8,'#36180c');
      ellipse(ctx,0,-3,18,6,'#aa6635');
      ellipse(ctx,0,-4,14,5,'#542811');
      roundRect(ctx,-3,-82,6,79,2,oak);
      for(const h of [7,13,70])ellipse(ctx,0,-h,5,2,'#e1ae57');
      for(const [dx,dy,r,color,band] of [[-15,-60,12,'#2d3944','#bb885d'],[14,-44,15,'#ecbd78','#873f20'],[0,-82,10,'#bd4d33','#feaa6b']]){
        stroke(ctx,[[0,dy+16],[dx,dy+10],[dx,dy-4]],'#693014',4);
        stroke(ctx,[[-1,dy+15],[dx-1,dy+9],[dx-1,dy-4]],'#d69e56',1.2);
        ellipse(ctx,dx,dy+1,r,3,'#321806');
        ellipse(ctx,dx,dy,r,2.7,color);
        roundRect(ctx,dx-8,dy-11,16,11,dx?3:6,color);
        roundRect(ctx,dx-8,dy-4,16,2,1,band);
        ellipse(ctx,dx-2,dy-10,5,1,'#ffe4ad55');
        if(!dx)ellipse(ctx,dx+2,dy-6,1.6,1.6,'#ffc45c');
      }
      ctx.restore();
    },
  },
  // ---- Law Office ----------------------------------------------------------
  // Jim's restricted-matter cabinet: steel, four drawers, a red flag on the top one.
  filecabinet: {
    w:1,h:1,solid:true,hitTest:cabinetHit(-18,18,-66,12),
    draw(ctx,ox,oy,prop) {
      box(ctx,ox,oy,-.32,-.32,.64,.64,3,'#2c3134');
      box(ctx,ox,oy,-.3,-.3,.6,.6,58,'#5d676b',3);
      face(ctx,ox,oy,-.3,.3,3,()=>{
        for(let i=0;i<4;i++){
          const y=-56+i*14;
          roundRect(ctx,1,y,17.2,12.6,1,'#727d80');ctx.strokeStyle='#3e474a';ctx.lineWidth=.6;ctx.strokeRect(1,y,17.2,12.6);
          ctx.fillStyle='#e6e1cf';ctx.fillRect(5.5,y+2,8,3.4);
          roundRect(ctx,6.5,y+8,6,1.6,.6,'#c9ccc0');
          ctx.fillStyle='#ffffff22';ctx.fillRect(1.4,y+.5,16.4,.6);
        }
        // Red "restricted" tab and a lock on the top drawer.
        ctx.fillStyle=prop?.study?'#236957':'#a3262c';ctx.fillRect(5.5,-54,8,3.4);ctx.fillStyle='#f3e9d2';ctx.font='bold 2.2px Verdana';ctx.fillText(prop?.study?'FILE':'RESTR.',6,-51.4);
        ctx.fillStyle='#d9b656';ctx.beginPath();ctx.arc(16,-51.5,1.1,0,Math.PI*2);ctx.fill();
      });
      papers(ctx,ox,oy,-.2,-.18,62);
    },
  },
  firmdirectory: {
    w:1,h:1,solid:true,hitTest:cabinetHit(-40,40,-100,12),
    draw(ctx,x,y){
      box(ctx,x,y,-.37,-.22,.74,.44,4,'#744626');
      box(ctx,x,y,-.31,-.16,.62,.32,2,'#dfae62',4);
      box(ctx,x,y,-.07,-.06,.14,.12,32,'#be8e44',5);
      ctx.save();ctx.translate(x,y-57);
      const brass=ctx.createLinearGradient(-40,-32,36,36);
      for(const [offset,color] of [[0,'#996038'],[.25,'#ffde91'],[.63,'#b87d43'],[1,'#f8d296']])brass.addColorStop(offset,color);
      roundRect(ctx,-41,-33,82,65,5,'#381e13');
      roundRect(ctx,-40,-32,80,62,4,brass);
      roundRect(ctx,-37,-29,74,56,2,'#172025');
      ctx.fillStyle=brass;ctx.fillRect(-34,-13,68,1);
      ctx.font='bold 10px Georgia';ctx.textAlign='center';ctx.fillStyle='#ffdfa2';
      ctx.fillText('H & F',0,-17);
      ctx.font='bold 8px Arial';ctx.textAlign='left';
      for(const [i,label] of ['Hardsell','Firestone','Conference','Lobby'].entries()){
        ctx.fillStyle=i===3?'#a2ecd6':'#ffedcb';
        ctx.fillText(4-i,-31,-3+i*9);ctx.fillText(label,-16,-3+i*9);
      }
      ctx.restore();
    },
  },
  // Free-standing brass sign. `text` is the single line on the board.
  floorsign: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      box(ctx,ox,oy,-.22,-.12,.44,.24,3,'#6e5a2c');
      box(ctx,ox,oy,-.03,-.03,.06,.06,38,'#b8912f',3);
      const c=p(ox,oy,0,0);
      ctx.save();ctx.translate(c.x,c.y-58);
      goldPlaque(ctx,0,0,76,26,[prop.text||'NOTICE','ASSOCIATES’ FLOOR →'],6.6);
      ctx.restore();
    },
  },
  // A low side table carrying a tabletop zen garden: sand tray, rake, two stones.
  zengarden: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy) {
      for(const [u,v] of [[-.3,-.3],[.24,-.3],[-.3,.24],[.24,.24]])box(ctx,ox,oy,u,v,.07,.07,22,'#3b2a1d');
      box(ctx,ox,oy,-.36,-.36,.72,.72,4,'#4a3423',22);
      box(ctx,ox,oy,-.3,-.3,.6,.6,3,'#2f2116',26);
      surface(ctx,ox,oy,-.27,-.27,29,()=>{
        const g=ctx.createLinearGradient(0,0,17,17);g.addColorStop(0,'#f1e6c8');g.addColorStop(1,'#d9c79d');
        ctx.fillStyle=g;ctx.fillRect(0,0,17.3,17.3);
        for(let y=1.5;y<17;y+=2){stroke(ctx,[[.8,y],[16.5,y]],'#b9a57a88',.5);}
        ctx.strokeStyle='#b9a57aaa';ctx.lineWidth=.5;
        for(const r of [2.6,4.2]){ctx.beginPath();ctx.arc(5,6,r,0,Math.PI*2);ctx.stroke();}
        ctx.beginPath();ctx.arc(12.5,12,2.8,0,Math.PI*2);ctx.stroke();
      });
      const a=p(ox,oy,-.12,-.08), b=p(ox,oy,.14,.12);
      ball(ctx,a.x,a.y-30.5,2.6,'#6f716b');ball(ctx,b.x,b.y-30,1.9,'#55574f');
      // The little wooden rake leaning across the tray.
      const r0=p(ox,oy,.02,.26), r1=p(ox,oy,.3,-.18);
      stroke(ctx,[[r0.x,r0.y-30],[r1.x,r1.y-33]],'#8a6238',1.1);
      stroke(ctx,[[r0.x-3,r0.y-30.6],[r0.x+3,r0.y-28.6]],'#8a6238',1.4);
    },
  },
  // Linda's walking treadmill: a long deck running toward the back wall, with
  // a console on an upright at the far end. Anchor is the far (north) tile.
  treadmill: {
    w:1,h:2,solid:true,
    draw(ctx,ox,oy,_prop,t=0) {
      box(ctx,ox,oy,-.3,-.34,.6,1.7,4,'#2b3034');
      box(ctx,ox,oy,-.3,-.34,.6,1.7,3,'#3b4247',4);
      surface(ctx,ox,oy,-.24,-.26,7.2,()=>{
        ctx.fillStyle='#16191c';ctx.fillRect(0,0,15.4,49);
        // The belt's seams scroll toward the back of the deck.
        const offset=(t*26)%7;
        for(let y=-7+offset;y<49;y+=7){if(y<0)continue;ctx.fillStyle='#ffffff14';ctx.fillRect(0,y,15.4,.9);}
        ctx.fillStyle='#d9b65666';ctx.fillRect(0,0,.9,49);ctx.fillRect(14.5,0,.9,49);
      });
      for(const u of [-.28,.22]) box(ctx,ox,oy,u,-.3,.06,.06,40,'#8f999c',7);
      box(ctx,ox,oy,-.3,-.34,.6,.1,7,'#22272b',44);
      face(ctx,ox,oy,-.3,-.24,44,()=>{
        roundRect(ctx,2,-6.4,15,5.4,1,'#0f1418');
        ctx.fillStyle='#7fe0b0';ctx.font='3.2px Verdana';ctx.fillText('2.4 mph',3.2,-2.4);
      });
      for(const u of [-.3,.26]) box(ctx,ox,oy,u,-.26,.05,.5,2.4,'#aab3b5',38);
    },
  },
  aptdoor: {w:1,h:1,solid:false,noShadow:true,draw:tudorDoor,hitTest:tudorDoorHit},
  elevator: {w:1,h:1,solid:false,noShadow:true,draw:tudorDoor,hitTest:tudorDoorHit},
  // A bank of ten brass mailboxes, one per apartment.
  mailboxes: {
    w: 2, h: 1, solid: false, noShadow: true,
    draw(ctx, ox, oy) {
      face(ctx, ox, oy, 0, .5, 0, () => {
        ctx.fillStyle = '#3a2f22'; ctx.fillRect(-12, -58, 54, 30);
        for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
          const x = -10 + c * 10.2, y = -56 + r * 13.5;
          const g = ctx.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, '#e2c56e'); g.addColorStop(1, '#a8842c');
          ctx.fillStyle = g; ctx.fillRect(x, y, 9, 12);
          ctx.fillStyle = '#3a2f22'; ctx.fillRect(x + 1.5, y + 2, 6, 1.2); ctx.beginPath(); ctx.arc(x + 4.5, y + 8, 1, 0, Math.PI * 2); ctx.fill();
        }
      });
    },
  },
  // Wall lamp with a warm halo.
  sconce: {
    w: 1, h: 1, solid: false, noShadow: true,
    draw(ctx, ox, oy) {
      const c = p(ox, oy, 0, .5);
      glow(ctx, c.x, c.y - 52, 30, '255,214,140', .28);
      face(ctx, ox, oy, 0, .5, 0, () => {
        ctx.fillStyle = '#b8912f'; ctx.fillRect(-1.2, -50, 2.4, 8);
        ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.moveTo(-5, -50); ctx.lineTo(5, -50); ctx.lineTo(3.4, -58); ctx.lineTo(-3.4, -58); ctx.closePath(); ctx.fill();
      });
    },
  },
  desk: { w: 2, h: 1, solid: true, draw(ctx,ox,oy,prop) { workstation(ctx,ox,oy,prop); } },
  executivedesk: { w: 3, h: 1, solid: true, draw(ctx,ox,oy,prop) { workstation(ctx,ox,oy,prop,true); } },
  filingstation: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy) {
      for(const u of [-.4,.68]) {
        box(ctx,ox,oy,u,-.3,.72,.62,48,'#7b8583',3);
        face(ctx,ox,oy,u,.32,3,()=>{
          for(let y=-45;y<-5;y+=14){
            roundRect(ctx,1,y,21,13,1,'#899591');ctx.strokeStyle='#5c6b65';ctx.lineWidth=.5;ctx.strokeRect(1,y,21,13);
            ctx.fillStyle='#deddd0';ctx.fillRect(6,y+3,11,4);ctx.fillStyle='#64746f';ctx.fillRect(8,y+4,7,.7);
            roundRect(ctx,8,y+9,8,1.5,.5,'#c2c6b3');
          }
        });
      }
      papers(ctx,ox,oy,.75,-.18,53);
    },
  },
  wallwindow: {
    w: 2, h: 1, solid: false, noShadow: true,
    draw(ctx, ox, oy, prop, t) {
      // This parallelogram follows the y=0 wall plane. Unlike the former
      // front-facing rectangle, it reads as part of the isometric wall.
      const leftBottom = { x: ox - 24, y: oy + 4 };
      const rightBottom = { x: ox + 24, y: oy + 28 };
      const leftTop = { x: leftBottom.x, y: leftBottom.y - 60 };
      const rightTop = { x: rightBottom.x, y: rightBottom.y - 60 };
      ctx.fillStyle = '#152a43';
      quad(ctx,
        leftTop.x, leftTop.y, rightTop.x, rightTop.y,
        rightBottom.x, rightBottom.y, leftBottom.x, leftBottom.y);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftTop.x, leftTop.y);
      ctx.lineTo(rightTop.x, rightTop.y);
      ctx.lineTo(rightBottom.x, rightBottom.y);
      ctx.lineTo(leftBottom.x, leftBottom.y);
      ctx.closePath();
      ctx.clip();

      const glow = 0.55 + Math.sin(t * 0.7 + prop.x) * 0.08;
      const buildings = [[-23, 25], [-12, 38], [0, 30], [11, 46], [22, 34]];
      ctx.fillStyle = '#0e1828';
      for (const [x, height] of buildings) {
        ctx.fillRect(ox + x, oy + 26 - height, 9, height + 18);
      }
      ctx.fillStyle = `rgba(217,182,86,${glow})`;
      for (let x = -19; x < 24; x += 11) {
        for (let y = -42; y < 18; y += 12) {
          if ((x + y + prop.x) % 3) ctx.fillRect(ox + x, oy + y, 2, 3);
        }
      }
      ctx.restore();

      ctx.strokeStyle = PAL.brass;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftTop.x, leftTop.y);
      ctx.lineTo(rightTop.x, rightTop.y);
      ctx.lineTo(rightBottom.x, rightBottom.y);
      ctx.lineTo(leftBottom.x, leftBottom.y);
      ctx.closePath();
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((leftTop.x + rightTop.x) / 2, (leftTop.y + rightTop.y) / 2);
      ctx.lineTo((leftBottom.x + rightBottom.x) / 2, (leftBottom.y + rightBottom.y) / 2);
      ctx.moveTo(leftTop.x, leftTop.y + 30);
      ctx.lineTo(rightTop.x, rightTop.y + 30);
      ctx.stroke();
    },
  },
  porthole: {
    w: 1, h: 1, solid: false, noShadow: true,
    draw(ctx, ox, oy, prop, t) {
      const glow = 0.45 + Math.sin(t * 0.7) * 0.08;
      ctx.fillStyle = PAL.brass;
      ctx.beginPath();
      ctx.arc(ox, oy - 34, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#152a43';
      ctx.beginPath();
      ctx.arc(ox, oy - 34, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(217,182,86,${glow})`;
      ctx.fillRect(ox - 3, oy - 37, 2, 3);
      ctx.fillRect(ox + 3, oy - 32, 2, 3);
    },
  },
  // Beds. The head is the north (far) end, against the back wall.
  bed: {
    w:2,h:3,solid:true,
    draw(ctx,ox,oy) { drawBed(ctx,ox,oy,{ depth:2.55, quilt:'#738e89', panel:'#6b5a4a', pillows:2 }); },
  },
  bigbed: {
    w:2,h:3,solid:true,
    draw(ctx,ox,oy) { drawBed(ctx,ox,oy,{ depth:2.75, quilt:'#3d5870', panel:'#2f4459', pillows:3, throw:'#b8912f' }); },
  },
  caseboard: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy) {
      // Cork board mounted on the back wall over a low file credenza.
      face(ctx, ox, oy, -.36, WALL_V, 0, () => {
        frame(ctx, 2, -72, 52, 32, 2.4, '#7a5534');
        ctx.fillStyle = '#b98d58'; ctx.fillRect(2, -72, 52, 32);
        for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 2 ? '#a57b4b' : '#c99d67'; ctx.fillRect(2 + (i * 37) % 51, -72 + (i * 23) % 31, .9, .9); }
        const notes = [[6,-68,11,13,'#f3e9d2',-.06],[21,-64,12,10,'#e9e2b7',.05],[36,-69,12,14,'#f3e9d2',.04],[9,-52,10,10,'#d6e3dc',.07],[40,-52,11,9,'#ecd0c4',-.05],[24,-51,10,8,'#f3e9d2',0]];
        for (const [x,y,w,h,color,a] of notes) {
          ctx.save(); ctx.translate(x + w/2, y + h/2); ctx.rotate(a);
          ctx.fillStyle = '#00000030'; ctx.fillRect(-w/2 + .8, -h/2 + .8, w, h);
          ctx.fillStyle = color; ctx.fillRect(-w/2, -h/2, w, h);
          ctx.fillStyle = '#7d7a72'; for (let ly = -h/2 + 3; ly < h/2 - 1; ly += 2) ctx.fillRect(-w/2 + 1.5, ly, w - 4 - (ly % 3), .4);
          ctx.restore();
        }
        stroke(ctx, [[11.5,-67],[27,-63],[42,-68],[45,-51],[29,-50],[14,-51],[11.5,-67]], '#a12b33', .55);
        for (const [x,y,c] of [[11.5,-67,'#c0392b'],[27,-63,'#2c5085'],[42,-68,'#c0392b'],[45,-51,'#b8912f'],[29,-50,'#c0392b'],[14,-51,'#2c5085']]) pin(ctx, x, y, c);
      });
      credenza(ctx, ox, oy, -.4, -.45, 1.85, .45, 26, '#6e4e36', 3);
      papers(ctx, ox, oy, -.2, -.4, 27);
      const b = p(ox, oy, 1.05, -.25); // banker's box
      box(ctx, ox, oy, .85, -.42, .36, .3, 9, '#c9b48c', 26);
      ctx.fillStyle = '#6e5b3e'; ctx.fillRect(b.x - 4, b.y - 31, 6, 1.4);
    },
  },
  bookshelf: {
    w: 2, h: 1, solid: true, noShadow: true,
    draw(ctx,ox,oy,prop) {
      const full=typeof prop.full==='function'?prop.full():true;
      // A full-height case standing against the back wall: plinth on the floor,
      // carcass with real depth, cornice on top. The face is 1.8 tiles (57.6 px)
      // wide; a centre upright splits it into two bays.
      const W=57.6, label=prop.label||'ETHICS TREATISES';
      // Contact shadow thrown forward onto the floor.
      surface(ctx,ox,oy,-.42,.02,0,()=>{
        const g=ctx.createLinearGradient(0,0,0,13);g.addColorStop(0,'rgba(10,8,14,.38)');g.addColorStop(1,'rgba(10,8,14,0)');
        ctx.fillStyle=g;ctx.fillRect(0,0,59,13);
      });
      box(ctx,ox,oy,-.42,-.5,1.84,.53,6,'#4d3626');
      box(ctx,ox,oy,-.4,-.5,1.8,.5,68,'#71503a',6);
      face(ctx,ox,oy,-.4,0,6,()=>{
        ctx.fillStyle='#241f1a';ctx.fillRect(1.5,-66,W-3,64);
        // Depth: the back panel is lighter toward the bottom of each bay.
        for(let row=0;row<3;row++){const g=ctx.createLinearGradient(0,-26-row*21,0,-5-row*21);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(90,66,44,.25)');ctx.fillStyle=g;ctx.fillRect(1.5,-26-row*21,W-3,21);}
        for(const x of [0,W/2-1,W-2]){ctx.fillStyle='#a78154';ctx.fillRect(x,-67,2,66);ctx.fillStyle='#00000030';ctx.fillRect(x+2,-67,1,66);}
        const bays=[[2.5,W/2-1],[W/2+1,W-2.5]];
        for(let row=0;row<3;row++) {
          const base=-5-row*21, perBay=full?5:row===0?2:0;
          bays.forEach(([left],bay)=>{
            for(let i=0;i<perBay;i++) {
              const n=bay*5+i, x=left+i*4.6, height=13+(n*7+row)%5;
              ctx.fillStyle=['#703e3d','#283e51','#485943','#9a7846'][(n+row)%4];ctx.fillRect(x,base-height,3.5,height);
              ctx.fillStyle='#ddc385';ctx.fillRect(x+.3,base-height+2,2.9,.7);ctx.fillRect(x+.3,base-2,2.9,.7);
              ctx.fillStyle='#ddcda1';ctx.fillRect(x+.8,base-height+5,1.8,3);
              ctx.fillStyle='#ffffff1c';ctx.fillRect(x+.3,base-height,.5,height);
              ctx.fillStyle='#00000030';ctx.fillRect(x+3,base-height,.5,height);
            }
          });
          ctx.fillStyle='#a37d51';ctx.fillRect(0,base,W,2);ctx.fillStyle='#483524';ctx.fillRect(0,base+2,W,1);
        }
        goldPlaque(ctx,W/2,-70,45,7,label,4.5);
      });
      box(ctx,ox,oy,-.45,-.5,1.9,.56,4,'#93734b',74);
    },
  },
  clientchair: {
    w:1,h:1,solid:true,
    hitTest(renderer,prop,mx,my){
      // Match the painted cushion and back, even when the elevator landing
      // occupies a lower tile on the same diagonal.
      const pt=renderer.worldToScreen(prop.x,prop.y);
      const dx=(mx-pt.x)/renderer.viewScale,dy=(my-pt.y)/renderer.viewScale;
      return dy>=-54&&dy<=9&&Math.abs(dx)<22;
    },
    draw(ctx,ox,oy,prop) {
      clientChairAt(ctx,ox,oy,0,prop?.facing==='n');
      prop?.trial?.atTable(prop.party)?.draw(ctx,ox,oy,0);
    },
  },
  // Three client chairs side by side: the courtroom's bar section.
  chairrow: {
    w:3,h:1,solid:true,
    draw(ctx,ox,oy,prop) { for(let i=0;i<3;i++) clientChairAt(ctx,ox,oy,i,prop?.facing==='n'); },
  },
  // `broken:()=>bool` draws Liz's pre-upgrade chair: a missing caster, a sagging
  // seat and a backrest that leans and is held together with tape.
  officechair: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      const n=prop?.facing==='n', broken=typeof prop?.broken==='function'?prop.broken():false;
      const sag=broken?5:0, cushion=broken?'#3e4e4f':'#43595b';
      const c=p(ox,oy,0,0);ctx.strokeStyle='#88958f';ctx.lineWidth=2;
      for(let i=0;i<(broken?4:5);i++){const a=i*Math.PI*2/5;const x=c.x+Math.cos(a)*15,y=c.y+Math.sin(a)*6;stroke(ctx,[[c.x,c.y-6],[x,y]],'#87928b',2);roundRect(ctx,x-2,y-1,4,3,1,'#202b30');}
      if(broken){const l=p(ox,oy,.38,.35);roundRect(ctx,l.x-2,l.y-1,4,3,1,'#202b30');stroke(ctx,[[l.x-3,l.y+2],[l.x+4,l.y+1]],'#87928b',1.2);}
      box(ctx,ox,oy,-.05,-.05,.1,.1,20-sag,'#87948f');
      box(ctx,ox,oy,-.3,-.25,.65,.62,7,'#344a4c',19-sag);
      if(broken){ctx.save();ctx.translate(c.x,c.y);ctx.transform(1,0,-.2,1,0,0);ctx.translate(-c.x,-c.y);}
      box(ctx,ox,oy,-.3,n?.2:-.34,.65,.14,30,'#283c41',26-sag);
      if(n) face(ctx,ox,oy,-.26,.34,26-sag,()=>{roundRect(ctx,0,-27,17,25,4,shade(cushion,-.12));stroke(ctx,[[2,-15],[15,-15]],'#728b8233',.6);if(broken)roundRect(ctx,3,-18,11,2,.5,'#b8a37a');});
      else face(ctx,ox,oy,-.26,-.2,26-sag,()=>{roundRect(ctx,0,-27,17,25,4,cushion);for(let y=-24;y<-4;y+=3)stroke(ctx,[[2,y],[15,y]],'#728b8244',.6);if(broken)roundRect(ctx,3,-18,11,2,.5,'#b8a37a');});
      if(broken)ctx.restore();
      for(const u of [-.34,.3]){box(ctx,ox,oy,u,.03,.07,.12,14,'#7a8983',16-sag);box(ctx,ox,oy,u-.02,-.07,.13,.45,3,'#263a3e',30-sag);}
    },
  },
  barberchair: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy) {
      const chrome = '#aebcba', leather = '#813e39';
      // Hydraulic pedestal, oxblood cushions, headrest and chrome footplate.
      box(ctx, ox, oy, -.36, -.34, .72, .68, 4, chrome);
      box(ctx, ox, oy, -.11, -.1, .22, .21, 12, chrome, 4);
      box(ctx, ox, oy, -.4, -.34, .8, .7, 10, leather, 16);
      box(ctx, ox, oy, -.39, .25, .78, .14, 23, leather, 26);
      box(ctx, ox, oy, -.13, .27, .26, .1, 9, chrome, 49);
      box(ctx, ox, oy, -.22, .25, .44, .16, 6, leather, 54);
      for (const u of [-.42, .34]) {
        box(ctx, ox, oy, u, -.19, .09, .11, 12, chrome, 24);
        box(ctx, ox, oy, u, -.27, .1, .54, 4, '#482e2a', 34);
      }
      box(ctx, ox, oy, -.26, -.57, .52, .21, 3, chrome, 9);
    },
  },
  barbermirror: {
    w: 3, h: 1, solid: true,
    draw(ctx, ox, oy) {
      face(ctx, ox, oy, -.42, WALL_V, 0, () => {
        roundRect(ctx, 0, -104, 92, 66, 9, '#62432d');
        roundRect(ctx, 3, -101, 86, 60, 7, '#caa863');
        roundRect(ctx, 6, -98, 80, 54, 6, '#a5c0bd');
        stroke(ctx, [[12,-62],[36,-90]], '#d7e7df', 2);
        stroke(ctx, [[19,-61],[28,-71]], '#d7e7df', 1);
      });
      credenza(ctx, ox, oy, -.43, -.43, 2.86, .6, 27, '#593b2c', 4);
      for (const [u, color] of [[0,'#789f8d'],[.24,'#b6bfc3'],[2.1,'#a57947']]) {
        box(ctx, ox, oy, u, -.3, .14, .14, 9, color, 31);
        box(ctx, ox, oy, u+.03, -.27, .08, .08, 3, '#ccba96', 40);
      }
      for (const lift of [31, 34]) box(ctx, ox, oy, 1, -.28, .55, .32, 3, '#e6decb', lift);
    },
  },
  cabinet: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy) {
      box(ctx,ox,oy,-.3,-.3,.6,.6,44,'#6f7f7c',3);
      face(ctx,ox,oy,-.3,.3,3,()=>{for(const y of [-41,-28,-15]){roundRect(ctx,1,y,17,12,1,'#89938a');ctx.strokeStyle='#4c6460';ctx.lineWidth=.6;ctx.strokeRect(1,y,17,12);ctx.fillStyle='#d7d3b9';ctx.fillRect(5,y+2,9,3);ctx.fillStyle='#bac2b0';ctx.fillRect(6,y+8,7,1.5);}});
    },
  },
  safe: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop) {
      const empty = typeof prop.empty === 'function' ? prop.empty() : false;
      for (const [u, v] of [[-.34,.22],[.26,.22],[-.34,-.3],[.26,-.3]]) box(ctx, ox, oy, u, v, .08, .08, 4, '#1b1e23');
      box(ctx, ox, oy, -.38, -.34, .76, .68, 46, '#3a4048', 4);
      box(ctx, ox, oy, -.4, -.36, .8, .72, 3, '#4a515a', 50);
      face(ctx, ox, oy, -.38, .34, 4, () => {
        roundRect(ctx, 2.5, -42, 19.5, 38, 1.5, '#2b3037');
        ctx.strokeStyle = '#555e68'; ctx.lineWidth = .7; ctx.strokeRect(3.3, -41.2, 17.9, 36.4);
        for (const y of [-36, -12]) roundRect(ctx, 1.4, y, 2, 5, .5, '#8b929a'); // hinges
        // combination dial
        ctx.fillStyle = '#20242a'; ctx.beginPath(); ctx.arc(11, -27, 5.2, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = PAL.brass; ctx.beginPath(); ctx.arc(11, -27, 4, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = PAL.brassLight; ctx.beginPath(); ctx.arc(10.4, -27.6, 2.4, 0, Math.PI*2); ctx.fill();
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillStyle = '#3d3320'; ctx.fillRect(11 + Math.cos(a) * 3.3 - .2, -27 + Math.sin(a) * 3.3 - .2, .5, .5); }
        // three-spoke handle
        for (let i = 0; i < 3; i++) { const a = i * 2.09 + .4; stroke(ctx, [[11, -15], [11 + Math.cos(a) * 4, -15 + Math.sin(a) * 4]], '#c9ccd0', 1); }
        ctx.fillStyle = '#9aa1a8'; ctx.beginPath(); ctx.arc(11, -15, 1.2, 0, Math.PI*2); ctx.fill();
        roundRect(ctx, 5, -39.5, 12, 4, .5, PAL.brass);
        ctx.fillStyle = '#2b2b33'; ctx.font = 'bold 2.6px Verdana'; ctx.textAlign = 'center';
        ctx.fillText(empty ? 'EMPTY' : 'CLIENT', 11, -36.6); ctx.textAlign = 'left';
      });
      if (!empty) {
        // Coin stacks on top of the safe, not floating in front of it.
        for (const [u, v, n] of [[-.15,-.1,5],[.08,-.18,3],[.02,.08,4]]) {
          const c = p(ox, oy, u, v);
          for (let i = 0; i < n; i++) {
            ctx.fillStyle = shade(PAL.brass, -.1); ctx.beginPath(); ctx.ellipse(c.x, c.y - 54 - i * 1.6, 4, 1.8, 0, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = PAL.brassLight; ctx.beginPath(); ctx.ellipse(c.x, c.y - 54.6 - i * 1.6, 4, 1.8, 0, 0, Math.PI*2); ctx.fill();
          }
        }
      }
    },
  },
  // Two-seat sofa. The backrest sits on the far edge; `facing: 'n'` turns the
  // sofa toward the back wall, so the backrest moves to the near edge and is
  // painted last, over the cushions.
  sofa: {
    w:1,h:2,solid:true,
    draw(ctx,ox,oy,prop) {
      if(prop.facing==='e'){
        ctx.save();ctx.translate(ox,oy);ctx.scale(-1,1);
        PROPS.sofa.draw(ctx,0,0,{...prop,facing:'s'});ctx.restore();return;
      }
      if(prop.leather?.()){
        ctx.save();ctx.translate(ox+16,oy+8);ctx.scale(.77,.77);
        leatherSofa(ctx,0,0,false);ctx.restore();
        return;
      }
      const n=prop?.facing==='n';
      for(const u of [-.32,1.14])for(const v of [-.2,.26])box(ctx,ox,oy,u,v,.12,.12,8,'#5c4837');
      box(ctx,ox,oy,-.4,-.25,1.8,.68,8,'#243953',8);
      if(!n)box(ctx,ox,oy,-.4,-.32,1.8,.17,30,'#28415e',10);
      for(const u of [-.24,.51]) {
        box(ctx,ox,oy,u,n?-.08:-.15,.69,.51,6,'#486681',16);
        box(ctx,ox,oy,u,n?.3:-.27,.69,.14,18,'#3b5872',20);
        if(!n)face(ctx,ox,oy,u,-.12,20,()=>{ctx.strokeStyle='#96aba155';ctx.lineWidth=.6;ctx.strokeRect(2,-16,17,13);});
      }
      for(const u of [-.42,1.2])box(ctx,ox,oy,u,-.22,.19,.62,18,'#395673',12);
      if(n){
        box(ctx,ox,oy,-.4,.3,1.8,.17,30,'#28415e',10);
        face(ctx,ox,oy,-.4,.47,10,()=>{ctx.strokeStyle='#96aba133';ctx.lineWidth=.6;ctx.strokeRect(3,-27,51.6,22);stroke(ctx,[[28.8,-27],[28.8,-5]],'#96aba133',.6);});
      }
    },
  },
  barcart: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy) {
      // Brass frame on wheels with two wooden trays.
      for (const [u, v] of [[-.32,-.28],[.27,-.28],[-.32,.25],[.27,.25]]) {
        const w = p(ox, oy, u + .025, v + .025);
        ctx.fillStyle = '#1d1b1f'; ctx.beginPath(); ctx.ellipse(w.x, w.y - 2, 2.6, 2.6, 0, 0, Math.PI*2); ctx.fill();
        box(ctx, ox, oy, u, v, .05, .05, 36, PAL.brass, 3);
      }
      box(ctx, ox, oy, -.34, -.3, .68, .6, 3, PAL.woodDark, 10);
      box(ctx, ox, oy, -.36, -.32, .72, .64, 3, '#6b4529', 30);
      surface(ctx, ox, oy, -.32, -.28, 33.5, () => { ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = .7; ctx.strokeRect(0, 0, 21, 18); });
      box(ctx, ox, oy, .3, -.3, .04, .6, 2, PAL.brassLight, 40); // handle
      // lower shelf bottles
      for (const [u, color] of [[-.15,'#3d5a73'],[.1,'#79854b']]) { const b = p(ox, oy, u, .1); ctx.fillStyle = color; ctx.fillRect(b.x - 2, b.y - 24, 4, 11); ctx.fillRect(b.x - 1, b.y - 27, 2, 3); }
      // decanter + glasses on top
      const c = p(ox, oy, -.08, -.05);
      ctx.fillStyle = '#d8e2e0bb'; ctx.beginPath(); ctx.moveTo(c.x - 6, c.y - 34); ctx.lineTo(c.x + 6, c.y - 34); ctx.lineTo(c.x + 5, c.y - 46); ctx.lineTo(c.x - 5, c.y - 46); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a4d2e'; ctx.fillRect(c.x - 5.4, c.y - 42, 10.8, 7.5);
      ctx.fillStyle = '#d8e2e0'; ctx.fillRect(c.x - 1.5, c.y - 50, 3, 4); ctx.beginPath(); ctx.arc(c.x, c.y - 52, 2.4, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ffffff99'; ctx.fillRect(c.x - 4, c.y - 45, 1, 9);
      for (const [u, v] of [[.15,.12],[.2,-.15]]) { const g = p(ox, oy, u, v); ctx.fillStyle = '#d8e2e0aa'; ctx.fillRect(g.x - 2.5, g.y - 40, 5, 6); ctx.fillStyle = '#b06c39'; ctx.fillRect(g.x - 2.5, g.y - 37, 5, 3); }
    },
  },
  paralegaldesk: { w: 2, h: 1, solid: true, draw(ctx,ox,oy) { workstation(ctx,ox,oy); } },
  // Associates' Floor: return the plate bounds to keep online tags clear.
  opendesk: { w: 2, h: 1, solid: true, draw(ctx,ox,oy,prop) {
    workstation(ctx,ox,oy,prop);
    return drawDeskPlate(ctx,ox,oy,prop);
  } },
  conftable: {
    w:3,h:2,solid:true,
    draw(ctx,ox,oy) {
      table(ctx,ox,oy,3,2,'#6d503e',32);
      for(const [u,v] of [[0,0],[1.4,.05],[.25,.65],[1.6,.68]])papers(ctx,ox,oy,u,v,37);
      surface(ctx,ox,oy,1,.4,37,()=>{roundRect(ctx,0,0,15,11,3,'#273b3e');roundRect(ctx,3,2,9,4,1,'#77a39b');for(let x=3;x<12;x+=3){ctx.fillStyle='#abbbb0';ctx.fillRect(x,8,1,1);}});
    },
  },
  tv: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      // Wall-mounted display over a media credenza.
      box(ctx, ox, oy, -.32, -.5, 1.65, .05, 34, '#16191e', 36);
      face(ctx, ox, oy, -.32, -.45, 0, () => {
        roundRect(ctx, 1.5, -68, 49.8, 30, 1, '#0c1824');
        bands(ctx, 1.5, -68, 49.8, 30, '#1f4766', -.07);
        ctx.fillStyle = PAL.parchment; ctx.font = 'bold 3.8px Verdana'; ctx.fillText('DEPOSITION PREP', 4, -63);
        const bars = [10, 15, 12, 19, 23];
        bars.forEach((h, i) => { ctx.fillStyle = i === 4 ? PAL.brassLight : '#6ea9c8'; ctx.fillRect(5 + i * 5, -41 - h * (.9 + Math.sin(t + i) * .02), 3.2, h * (.9 + Math.sin(t + i) * .02)); });
        stroke(ctx, [[5,-41],[30,-41]], '#9fc3d6', .5);
        for (let y = -57; y < -42; y += 3.5) { ctx.fillStyle = '#9fc3d6aa'; ctx.fillRect(33, y, 15 - (y % 2) * 3, 1.1); }
        ctx.fillStyle = `rgba(255,255,255,${0.05 + Math.sin(t) * 0.02})`; ctx.beginPath(); ctx.moveTo(30, -68); ctx.lineTo(51, -68); ctx.lineTo(51, -54); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#90d4b2'; ctx.fillRect(47, -39.3, 1.5, .8);
      });
      credenza(ctx, ox, oy, -.38, -.45, 1.8, .42, 22, '#5d4232', 3);
      const s = p(ox, oy, 1.1, -.25); roundRect(ctx, s.x - 6, s.y - 26, 12, 4, 1, '#1d2329'); ctx.fillStyle = '#7fb8a6'; ctx.fillRect(s.x - 1, s.y - 24.8, 2, .8);
    },
  },
  aiworkstation: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      box(ctx, ox, oy, -0.35, -0.35, 0.7, 0.7, 24, PAL.ink);
      const c = p(ox, oy, 0, 0);
      const g = 0.5 + Math.sin(t * 2.5) * 0.2;
      ctx.fillStyle = `rgba(120,220,180,${g})`;
      ctx.fillRect(c.x - 10, c.y - 44, 20, 14);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(c.x - 12, c.y - 46, 24, 2);
    },
  },

  // ---- Courthouse ----------------------------------------------------------
  counseltable: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy) {
      table(ctx,ox,oy,2,1,'#876346',32);papers(ctx,ox,oy,-.2,.05,37);papers(ctx,ox,oy,.65,.08,37);
      const c=p(ox,oy,1.15,.15);stroke(ctx,[[c.x,c.y-37],[c.x,c.y-50],[c.x-4,c.y-54]],'#34413f',1.2);roundRect(ctx,c.x-6,c.y-55,5,2,1,'#1b292c');
    },
  },
  clerkcounter: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy,prop){workstation(ctx,ox,oy,prop);},
  },
  // The court reporter's desk: the clerk counter's table with no monitor or
  // keyboard. The robot reporter brings its own stenotype, so the top stays
  // clear apart from a paper tray, a stack of fan-fold steno paper, a water
  // glass and a brass plate on the apron.
  reporterdesk: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy) {
      const lift=33;
      table(ctx,ox,oy,2,1,'#87684d',lift);
      box(ctx,ox,oy,-.3,-.18,.5,.58,26,'#72553e',3);
      face(ctx,ox,oy,-.3,.4,3,()=>{
        for(let y=-24;y<-4;y+=8){ctx.strokeStyle='#453c31';ctx.lineWidth=.6;ctx.strokeRect(1,y,14,7);ctx.fillStyle='#bba474';ctx.fillRect(5,y+3,6,1.2);}
      });
      // paper tray at the far right corner with a few sheets in it
      surface(ctx,ox,oy,1.02,-.32,lift+5,()=>{
        roundRect(ctx,0,0,17,12,1,'#2f353a');roundRect(ctx,1,1,15,10,.8,'#454c53');
        roundRect(ctx,1.6,1.4,13.8,9.2,.5,'#e9e4d6');roundRect(ctx,2.2,.6,13.8,9.2,.5,'#f3efe4');
        for(let y=3;y<8;y+=2)stroke(ctx,[[4,y],[13-(y%3)*2,y]],'#9aa09a',.5);
      });
      // fan-fold steno paper: a squat stack with alternating fold shadows and a loose tail
      surface(ctx,ox,oy,-.22,-.3,lift+5,()=>{
        roundRect(ctx,.6,.6,9,15,.6,'#c9c3b2');roundRect(ctx,0,0,9,15,.6,'#efeadb');
        for(let y=1.6;y<14;y+=1.6){ctx.fillStyle=((y/1.6)|0)%2?'#00000012':'#ffffff55';ctx.fillRect(.4,y,8.2,.8);}
        roundRect(ctx,9,10,7,4,.4,'#e6e1d1');roundRect(ctx,15,8,4,6,.4,'#efeadb');
        stroke(ctx,[[2,2],[2,13]],'#d47070',.5);
      });
      // water glass, half full
      const g=p(ox,oy,1.3,.3), gy=g.y-lift-4;
      ctx.fillStyle='#9cc7d8aa';ctx.fillRect(g.x-2.6,gy-4.5,5.2,4.5);
      ctx.fillStyle='#d6ecf255';ctx.fillRect(g.x-2.6,gy-9.5,5.2,9.5);
      ctx.strokeStyle='#e8f4f8cc';ctx.lineWidth=.6;ctx.strokeRect(g.x-2.6,gy-9.5,5.2,9.5);
      ctx.fillStyle='#ffffffaa';ctx.beginPath();ctx.ellipse(g.x,gy-9.5,2.6,1.1,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffffff99';ctx.fillRect(g.x-1.8,gy-8,.7,6);
      // brass plate on the front apron
      face(ctx,ox,oy,.55,.39,lift+4,()=>goldPlaque(ctx,15,-1.6,32,6,'COURT REPORTER',3.3));
    },
  },
  // ---- Supreme Court --------------------------------------------------------
  // The justices' bench: a carpeted dais, nine high-backed chairs, a straight
  // centre section and two wings angled toward the room (as the real bench
  // has been since 1972). The private aisle is behind the desktop.
  scotusbench: {
    w:9,h:2,solid:true,
    seatAt(renderer, prop, mx, my) {
      const at = renderer.worldToScreen(prop.x, prop.y);
      const x = (mx - at.x) / renderer.viewScale, y = (my - at.y) / renderer.viewScale;
      return benchChairs.findIndex(c => {
        const dx = x - c.plate.x;
        return (Math.abs(x - c.x) <= 14 && y >= c.y - 94 && y <= c.y - 48)
          || (Math.abs(dx) <= 15 && Math.abs(y - c.plate.y - dx * .5) <= 9);
      });
    },
    draw(ctx,ox,oy,prop,t) {
      const WOOD='#6b4a36', TOP='#8a6447', lift=12;
      box(ctx,ox,oy,-.52,-.5,9.04,2,6,'#7a3b3b');
      box(ctx,ox,oy,-.52,-.5,9.04,1.5,6,'#8a4444',6);
      const { seats } = prop, court = prop.getCourt?.();
      benchChairs.forEach((c, i) => {
        const member = court?.members[i];
        if (!member) drawRobotJustice(ctx, ox+c.x, oy+c.y, seats[i].look.robotJustice, { seated: true });
        else if (member.place === 'seat') member.actor.draw(ctx, ox+c.x, oy+c.y, t);
        else drawJudgeChair(ctx, ox+c.x, oy+c.y);
      });
      // At the right-hand turn the robot passes in front of the wing before
      // stepping onto the floor. At the left end it stays behind the wood.
      function drawAisle(front) {
        for (const { place, side, actor, gate } of court?.members || []) {
          if (place !== 'aisle' || (side > 0 && actor.y > prop.y - .05) !== front) continue;
          const at = p(ox,oy,actor.x-prop.x,actor.y-prop.y);
          const rise = Math.min(1, Math.max(0, gate.y-actor.y));
          actor.draw(ctx, at.x, at.y-daisHeight*rise, t);
        }
      }
      drawAisle(false);
      const leftWing=[[-.5,.03],[2.5,-.3],[2.5,.45],[-.5,.78]], rightWing=[[5.5,-.3],[8.5,.03],[8.5,.78],[5.5,.45]];
      box(ctx,ox,oy,2.5,-.3,3,.75,40,WOOD,lift);
      slab(ctx,ox,oy,leftWing,40,lift,WOOD);
      slab(ctx,ox,oy,rightWing,40,lift,WOOD);
      box(ctx,ox,oy,2.5,-.36,3,.86,4,TOP,lift+40);
      slab(ctx,ox,oy,[[-.56,-.03],[2.5,-.36],[2.5,.5],[-.56,.84]],4,lift+40,TOP);
      slab(ctx,ox,oy,[[5.5,-.36],[8.56,-.03],[8.56,.84],[5.5,.5]],4,lift+40,TOP);
      // Panelling and nameplates along the three front faces.
      const panels=(L,n,names)=>{
        const w=L/n;
        for(let i=0;i<n;i++){
          ctx.strokeStyle='#c89e5d';ctx.lineWidth=1;ctx.strokeRect(i*w+4,-36,w-8,27);ctx.strokeStyle='#4d3429';ctx.strokeRect(i*w+6,-34,w-12,23);
          goldPlaque(ctx,i*w+w/2,-17,w-4,8,names[i].surname.toUpperCase(),4.3);
        }
      };
      edgeFace(ctx,ox,oy,leftWing[3],leftWing[2],lift,(L)=>panels(L,3,seats.slice(0,3)));
      face(ctx,ox,oy,2.5,.45,lift,()=>panels(3*32,3,seats.slice(3,6)));
      edgeFace(ctx,ox,oy,rightWing[3],rightWing[2],lift,(L)=>panels(L,3,seats.slice(6,9)));
      // Gavel and the status plate on the centre section.
      const g=p(ox,oy,4.9,.1);ctx.fillStyle='#bb9965';ctx.beginPath();ctx.ellipse(g.x,g.y-lift-47,7,3,0,0,Math.PI*2);ctx.fill();stroke(ctx,[[g.x-4,g.y-lift-50],[g.x+7,g.y-lift-57]],'#654631',2);roundRect(ctx,g.x+3,g.y-lift-61,9,5,1,'#5e3e28');
      const status = {recess:'COURT IN RECESS', returning:'ALL RISE', session:'IN SESSION'};
      face(ctx,ox,oy,4,.46,lift+42,()=>goldPlaque(ctx,0,3.5,58,10,status[court?.phase || 'session'],4.5));
      drawAisle(true);
    },
  },
  // The arguing lawyer's lectern, with the Marshal's white and red timing lights.
  lectern: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      box(ctx,ox,oy,-.22,-.18,.44,.36,4,'#5a3f2e');
      box(ctx,ox,oy,-.14,-.12,.28,.24,30,'#6d4b36',4);
      box(ctx,ox,oy,-.26,-.3,.52,.52,5,'#7a5640',34);
      papers(ctx,ox,oy,-.14,-.18,40);
      const c=p(ox,oy,.1,-.1);stroke(ctx,[[c.x,c.y-39],[c.x,c.y-54],[c.x-4,c.y-58]],'#34413f',1.2);roundRect(ctx,c.x-6,c.y-59,5,2,1,'#1b292c');
      const phase=prop.hearing?0:Math.floor(t/5)%3;
      face(ctx,ox,oy,-.14,.12,4,()=>{roundRect(ctx,1,-24,7,5,.8,'#2b2420');ctx.fillStyle=phase===1?'#fff6d0':'#5a5752';ctx.fillRect(2,-23,2.2,3);ctx.fillStyle=phase===2?'#ff5a4a':'#5a3a38';ctx.fillRect(5,-23,2.2,3);});
    },
  },
  // A pew turned along the side walls: press on the left (`facing:'e'`, the
  // default), the justices' guests on the right (`facing:'w'`).
  pressbench: {
    w:1,h:2,solid:true,
    draw(ctx,ox,oy,prop) {
      const e=prop?.facing!=='w';
      for(const v of [-.3,1.2])box(ctx,ox,oy,-.25,v,.5,.12,17,'#594531');
      box(ctx,ox,oy,-.24,-.4,.62,1.85,5,'#94704a',17);
      for(const z of [24,34])box(ctx,ox,oy,e?-.29:.26,-.4,.12,1.85,8,'#a07b52',z);
      for(const v of [-.39,1.34])box(ctx,ox,oy,e?-.3:.24,v,.15,.1,43,'#6b4c34');
    },
  },
  // One tile of brass rail; neighbours join into the bar that divides the
  // public gallery from the well of the court.
  brassrail: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy) {
      box(ctx,ox,oy,-.5,-.02,1,.04,1.6,'#6b5a2f',12);
      box(ctx,ox,oy,-.5,-.02,1,.04,2.2,PAL.brass,22);
      box(ctx,ox,oy,-.06,-.06,.12,.12,3,'#6b5a2f');
      box(ctx,ox,oy,-.035,-.035,.07,.07,24,PAL.brass,3);
      const c=p(ox,oy,0,0);ball(ctx,c.x,c.y-29,2.4,PAL.brassLight);
    },
  },
  // A fluted Siena-marble column with a plinth and capital, taller than the walls.
  marblecolumn: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy) {
      const column=texture('pillar');
      if (column) {
        ctx.drawImage(column,ox-23,oy-125,46,136);
        return;
      }
      box(ctx,ox,oy,-.3,-.3,.6,.6,5,'#d9d2c4');
      box(ctx,ox,oy,-.24,-.24,.48,.48,4,'#e2dccf',5);
      box(ctx,ox,oy,-.18,-.18,.36,.36,104,'#e8e2d4',9);
      face(ctx,ox,oy,-.18,.18,9,()=>{for(let x=1.5;x<11;x+=2.3)stroke(ctx,[[x,-102],[x,-2]],'rgba(70,60,50,.18)',.8);});
      faceU(ctx,ox,oy,.18,.18,9,()=>{for(let x=1.5;x<11;x+=2.3)stroke(ctx,[[x,-102],[x,-2]],'rgba(70,60,50,.26)',.8);});
      box(ctx,ox,oy,-.26,-.26,.52,.52,4,'#e6e0d3',113);
      box(ctx,ox,oy,-.3,-.3,.6,.6,4,'#ece7db',117);
      const c=p(ox,oy,0,0);for(const dx of [-10,10])ball(ctx,c.x+dx,c.y-116,2,'#e4ddcc');
    },
  },
  // Red velvet drapes on the back wall behind the bench (y=0 wall plane).
  drape: {
    w:2,h:1,solid:false,noShadow:true,
    draw(ctx,ox,oy) {
      face(ctx,ox,oy,-.5,.5,0,()=>{
        bands(ctx,0,-74,64,72,'#7a1f24',-.25,8);
        for(let x=4;x<64;x+=8){ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(x,-72,2.4,70);ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(x+4,-72,1.6,70);}
        roundRect(ctx,-1,-77,66,7,1,'#8d6b2a');ctx.fillStyle='#d9b656';for(let x=2;x<64;x+=6)ctx.fillRect(x,-71.5,3,1.5);
      });
    },
  },
  // A flag on a pole: tall and flying on the street (`outdoor:true`), hanging
  // beside the bench indoors.
  flag: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop,t) {
      const out=!!prop?.outdoor, tall=out?150:82;
      box(ctx,ox,oy,-.2,-.2,.4,.4,4,'#8d8577');
      box(ctx,ox,oy,-.035,-.035,.07,.07,tall,'#d8d2c4',4);
      const c=p(ox,oy,0,0), top=c.y-tall-4;ball(ctx,c.x,top-3,2.6,PAL.brassLight);
      const wave=Math.sin(t*2+ox*.01)*2, W=out?26:18, H=out?16:30;
      ctx.save();ctx.translate(c.x+1,top+2);
      ctx.beginPath();
      if(out){ctx.moveTo(0,0);ctx.quadraticCurveTo(W*.5,wave,W,wave*.4);ctx.lineTo(W,H+wave*.4);ctx.quadraticCurveTo(W*.5,H+wave,0,H);}
      else{ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W+wave*.3,H);ctx.quadraticCurveTo(W/2,H+3,wave*.3,H);}
      ctx.closePath();ctx.save();ctx.clip();
      for(let i=0;i<13;i++){ctx.fillStyle=i%2?'#f1ede2':'#b3202c';if(out)ctx.fillRect(0,i*H/13,W+4,H/13+.5);else ctx.fillRect(i*W/13,0,W/13+.5,H+4);}
      ctx.fillStyle='#27355e';if(out)ctx.fillRect(0,0,W*.4,H*7/13);else ctx.fillRect(0,0,W*7/13,H*.4);
      ctx.fillStyle='#fff';for(let r=0;r<3;r++)for(let i=0;i<4;i++)ctx.fillRect(1+i*2.2+(r%2)*1.1,1.2+r*(out?2.4:3),.8,.8);
      ctx.restore();
      ctx.strokeStyle='#d9b656';ctx.lineWidth=.8;ctx.beginPath();if(out){ctx.moveTo(W,wave*.4);ctx.lineTo(W,H+wave*.4);}else{ctx.moveTo(W,0);ctx.lineTo(W+wave*.3,H);}ctx.stroke();
      ctx.restore();
    },
  },
  // A marble bust on a pedestal with a brass name plate (`short`).
  // A marble portrait bust on a fluted pedestal, lit from the left in three
  // marble tones. `prop.look` picks the sitter's hair: { wig } for an
  // 18th-century side-curled wig, { beard }, { moustache }, { bald } (beard
  // and bald combine). Without it, short hair.
  // The archive0 elevation already paints three bookcases on the left wall.
  justice_shelves: {
    w:1,h:1,solid:false,noShadow:true,
    draw(ctx,x,y){
      ctx.save();
      ctx.transform(1,-.5,0,1,x,y-96);
      goldPlaque(ctx,0,0,138,24,'Justices Library',15);
      ctx.restore();
    },
    hitTest(view,prop,mx,my){
      const origin=view.worldToScreen(0,0);
      const x=(origin.x-mx)/view.viewScale, y=(my-origin.y)/view.viewScale-x*.5;
      return x>5 && x<prop.y*64-7 && y<11 && y>-180;
    },
  },
  bust: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      if (!prop || typeof document==='undefined')return PROPS.bust.carve(ctx,ox,oy,prop);
      ctx.drawImage(bustImage(prop),ox-22,oy-76,44,88);
    },
    hitTest(view,prop,mx,my) {
      const {x,y}=view.worldToScreen(prop.x,prop.y);
      return Math.abs(mx-x)<=19*view.viewScale && my>=y-74*view.viewScale && my<=y+10*view.viewScale;
    },
    carve(ctx,ox,oy,prop) {
      const look=prop?.look||{}, M='#ece6d8', MID=shade(M,-.09), DK=shade(M,-.2), LT=shade(M,.06), HAIR=shade(M,-.14);
      // pedestal: base and cap mouldings around a fluted shaft
      box(ctx,ox,oy,-.3,-.3,.6,.6,3,'#cfc8b8');
      box(ctx,ox,oy,-.26,-.26,.52,.52,3,'#d9d3c4',3);
      box(ctx,ox,oy,-.2,-.2,.4,.4,26,'#e2dccd',6);
      face(ctx,ox,oy,-.2,.2,6,()=>{for(let x=1.4;x<12;x+=2.6){stroke(ctx,[[x,-1.5],[x,-24.5]],'#00000022',1);stroke(ctx,[[x+1.1,-1.5],[x+1.1,-24.5]],'#ffffff40',.6);}});
      faceU(ctx,ox,oy,.2,.2,6,()=>{for(let x=1.4;x<12;x+=2.6){stroke(ctx,[[x,-1.5],[x,-24.5]],'#00000033',1);stroke(ctx,[[x+1.1,-1.5],[x+1.1,-24.5]],'#ffffff26',.6);}});
      box(ctx,ox,oy,-.24,-.24,.48,.48,2.5,'#e6e0d2',32);
      box(ctx,ox,oy,-.27,-.27,.54,.54,2,'#eae4d6',34.5);
      // brass name plate on the shaft
      face(ctx,ox,oy,-.2,.2,6,()=>goldPlaque(ctx,6.4,-12,12,4.2,(prop?.short||'').slice(0,9),2.3));
      // walnut socle
      box(ctx,ox,oy,-.14,-.14,.28,.28,5,'#4a3222',36.5);
      box(ctx,ox,oy,-.16,-.16,.32,.32,1.2,'#5a3e2a',41.5);
      const c=p(ox,oy,0,0), cx=c.x, b=c.y-43, hy=b-20.5;
      // draped shoulders tapering to the neck, with robe folds and a lapel V
      const torso=()=>{ctx.beginPath();ctx.moveTo(cx-12.5,b+.5);ctx.quadraticCurveTo(cx-12.5,b-7,cx-6,b-9.5);ctx.lineTo(cx+6,b-9.5);ctx.quadraticCurveTo(cx+12.5,b-7,cx+12.5,b+.5);ctx.closePath();};
      ctx.fillStyle=MID;torso();ctx.fill();
      ctx.save();torso();ctx.clip();
      ctx.fillStyle=LT;ctx.fillRect(cx-13,b-10,8,11);
      ctx.fillStyle=DK;ctx.fillRect(cx+5,b-10,8,11);
      for(const [x1,x2] of [[-10,-6],[-8,-3],[9,5],[7,3]])stroke(ctx,[[cx+x1,b-6],[cx+x2,b+1]],'#00000022',.8);
      stroke(ctx,[[cx-4,b-9.5],[cx-.5,b-2]],'#ffffff55',.9);
      stroke(ctx,[[cx+4,b-9.5],[cx+.5,b-2]],'#00000033',.9);
      stroke(ctx,[[cx,b-2],[cx,b+1]],'#00000033',.8);
      ctx.fillStyle='#ffffff30';ctx.fillRect(cx-13,b-10,26,.8);
      ctx.restore();
      // neck
      ctx.fillStyle=MID;ctx.fillRect(cx-3,b-14,6,5.5);
      ctx.fillStyle=LT;ctx.fillRect(cx-3,b-14,1.6,5.5);
      ctx.fillStyle=DK;ctx.fillRect(cx+1.2,b-14,1.8,5.5);
      ctx.fillStyle='#00000022';ctx.fillRect(cx-3,b-14,6,1.5);
      // head: cranium ellipse over a narrower jaw
      const head=()=>{ctx.beginPath();ctx.ellipse(cx,hy,6,6.6,0,0,Math.PI*2);ctx.ellipse(cx,hy+3.2,4.6,4.4,0,0,Math.PI*2);};
      ctx.fillStyle=MID;head();ctx.fill();
      ctx.save();head();ctx.clip();
      ctx.fillStyle=LT;ctx.beginPath();ctx.ellipse(cx-2.2,hy-1.5,5,6.2,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=DK;ctx.beginPath();ctx.ellipse(cx+5.6,hy+1,3.4,7.5,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#00000014';ctx.beginPath();ctx.ellipse(cx+2.6,hy+4.6,3.2,2.6,.3,0,Math.PI*2);ctx.fill();   // cheek / jaw
      ctx.fillStyle='#00000012';ctx.beginPath();ctx.ellipse(cx-3.6,hy+4,1.8,2,-.3,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffffff44';ctx.fillRect(cx-4,hy-2.4,8,1);                                                  // brow ridge
      ctx.fillStyle='#00000018';ctx.fillRect(cx-4.2,hy-1.4,8.4,1.1);
      for(const s of [-1,1]){ctx.fillStyle='#0000002a';ctx.beginPath();ctx.ellipse(cx+s*2.3,hy+.2,1.6,1,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#00000026';ctx.beginPath();ctx.ellipse(cx+s*2.3,hy+.5,.9,.5,0,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle=LT;ctx.beginPath();ctx.moveTo(cx-.3,hy-.2);ctx.lineTo(cx-1.4,hy+3.6);ctx.lineTo(cx+.3,hy+3.8);ctx.closePath();ctx.fill();   // nose wedge
      ctx.fillStyle=DK;ctx.beginPath();ctx.moveTo(cx-.3,hy-.2);ctx.lineTo(cx+.3,hy+3.8);ctx.lineTo(cx+1.7,hy+3.4);ctx.closePath();ctx.fill();
      ctx.fillStyle='#00000022';ctx.fillRect(cx-1.2,hy+3.8,3,.7);
      stroke(ctx,[[cx-1.8,hy+5.7],[cx,hy+6],[cx+1.8,hy+5.7]],'#00000055',.7);                                 // mouth
      stroke(ctx,[[cx-1.2,hy+6.9],[cx+1.2,hy+6.9]],'#ffffff40',.6);
      ctx.fillStyle='#ffffffb0';ctx.beginPath();ctx.ellipse(cx-2.4,hy-2.3,1.1,.6,0,0,Math.PI*2);ctx.fill();   // specular
      ctx.restore();
      // ears
      for(const s of [-1,1]){ctx.fillStyle=s<0?LT:DK;ctx.beginPath();ctx.ellipse(cx+s*6,hy+1.6,1.1,1.9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#00000030';ctx.beginPath();ctx.ellipse(cx+s*6.1,hy+1.8,.5,1.1,0,0,Math.PI*2);ctx.fill();}
      // hair: a cap clipped above the hairline, so the forehead stays bare
      const cap=(rx,ry,dy,line,col)=>{ctx.save();ctx.beginPath();ctx.rect(cx-10,hy-12,20,12+line);ctx.clip();ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(cx,hy+dy,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.restore();};
      if(look.wig){
        cap(7.2,7.2,-.4,-3.6,LT);ctx.save();ctx.translate(4.2,0);cap(3.2,6.6,-1,-3.6,DK);ctx.restore();ctx.save();ctx.translate(-3,0);cap(2.6,3,-5,-3.6,'#ffffff40');ctx.restore();
        for(let x=cx-5;x<cx+6;x+=2.2)stroke(ctx,[[x,hy-7.2],[x+.6,hy-3.8]],'#00000018',.6);
        for(const s of [-1,1])for(let k=0;k<2;k++)ball(ctx,cx+s*(6.6+k*.3),hy+.4+k*2.7,1.7,k?MID:LT);
      } else if(!look.bald){
        cap(6.3,6.9,0,-3.2,HAIR);cap(3,2.6,-4,-3.2,shade(M,-.06));
        stroke(ctx,[[cx-1.5,hy-6.7],[cx-1.2,hy-3.4]],'#00000030',.6);
        for(const s of [-1,1]){ctx.fillStyle=HAIR;ctx.beginPath();ctx.ellipse(cx+s*5.7,hy-1.2,.9,2.2,0,0,Math.PI*2);ctx.fill();}
      } else {
        for(const s of [-1,1]){ctx.fillStyle=s<0?HAIR:shade(M,-.22);ctx.beginPath();ctx.ellipse(cx+s*5.6,hy-.6,1.3,2.6,0,0,Math.PI*2);ctx.fill();}
        ctx.fillStyle='#ffffff90';ctx.beginPath();ctx.ellipse(cx-2,hy-4.8,1.7,.9,.3,0,Math.PI*2);ctx.fill();
      }
      if(look.beard){
        ctx.fillStyle=MID;ctx.beginPath();ctx.moveTo(cx-5.6,hy+1.8);ctx.quadraticCurveTo(cx-6.4,hy+9,cx,hy+10.6);ctx.quadraticCurveTo(cx+6.4,hy+9,cx+5.6,hy+1.8);ctx.quadraticCurveTo(cx+4,hy+4.6,cx+2.2,hy+5);ctx.lineTo(cx-2.2,hy+5);ctx.quadraticCurveTo(cx-4,hy+4.6,cx-5.6,hy+1.8);ctx.closePath();ctx.fill();
        for(let i=0;i<6;i++){const x=cx-4.5+i*1.8;stroke(ctx,[[x,hy+5.4],[x-.5,hy+7.6],[x+.3,hy+9.4]],i<3?'#ffffff55':'#00000030',.6);}
        stroke(ctx,[[cx-1.6,hy+5.6],[cx,hy+5.9],[cx+1.6,hy+5.6]],'#00000055',.7);
      }
      if(look.moustache){ctx.strokeStyle=look.beard?'#00000040':DK;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(cx-2.8,hy+5.7);ctx.quadraticCurveTo(cx-1.2,hy+3.9,cx,hy+4.9);ctx.quadraticCurveTo(cx+1.2,hy+3.9,cx+2.8,hy+5.7);ctx.stroke();}
    },
  },
  // A museum plaque on a short brass post: a section letter and a short title.
  // A brass wall plaque: engraved title, a line of smaller text, four screws.
  // Wall-plane and walk-through (it hangs on the back wall above the bar).
  goldplaque: {
    w:1,h:1,solid:false,noShadow:true,
    draw(ctx,ox,oy,prop,t) {
      face(ctx,ox,oy,-.5,WALL_V,0,()=>{
        const w=34,h=20,x=-1,y=-94;
        roundRect(ctx,x-1,y-1,w+2,h+2,2,'#5a4316');
        const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#e7c768');g.addColorStop(.5,'#b58b2a');g.addColorStop(1,'#e2bd5a');
        roundRect(ctx,x,y,w,h,1.6,g);
        ctx.strokeStyle='#7a5b18';ctx.lineWidth=.6;ctx.strokeRect(x+1.5,y+1.5,w-3,h-3);
        for(const [sx,sy] of [[x+2.2,y+2.2],[x+w-2.2,y+2.2],[x+2.2,y+h-2.2],[x+w-2.2,y+h-2.2]]){ctx.fillStyle='#6b4f14';ctx.beginPath();ctx.arc(sx,sy,.8,0,Math.PI*2);ctx.fill();}
        ctx.fillStyle='#3d2c0a';ctx.textAlign='center';
        ctx.font='bold 4.6px Georgia';ctx.fillText('SHANNON’S',x+w/2,y+7.2);
        ctx.font='italic 2.1px Georgia';ctx.fillText('Established Over Counsel’s',x+w/2,y+11.2);ctx.fillText('Strongest Objections',x+w/2,y+14.2);
        ctx.font='1.6px Verdana';ctx.fillText('D. M. SHANNON · 1955–2019',x+w/2,y+17.4);
        ctx.textAlign='left';
        // a slow sheen
        const k=((t||0)*.25)%2; if(k<1){ctx.save();ctx.globalAlpha=.22*(1-Math.abs(k*2-1));ctx.fillStyle='#fff8d8';ctx.fillRect(x+k*w-3,y,5,h);ctx.restore();}
      });
      const c=p(ox,oy,0,0);glow(ctx,c.x,c.y-80,22,'233,196,106',.05);
    },
  },
  plaque: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      box(ctx,ox,oy,-.14,-.1,.28,.2,3,'#6e5a2c');
      box(ctx,ox,oy,-.025,-.025,.05,.05,24,'#8c7a44',3);
      const c=p(ox,oy,0,0);
      ctx.save();ctx.translate(c.x,c.y-30);ctx.transform(1,.18,-.35,.9,0,0);
      const name=(prop?.short||prop?.title||'').slice(0,18).toUpperCase();
      goldPlaque(ctx,0,-1,33,16,prop?.section?[prop.section,name]:name,4.6);
      ctx.restore();
    },
  },
  // The bronze doors into the courtroom, set in the Great Hall's back wall.
  bronzedoors: {
    w:2,h:1,solid:false,noShadow:true,
    draw(ctx,ox,oy) {
      face(ctx,ox,oy,-.5,.5,0,()=>{
        roundRect(ctx,2,-77,60,77,1,'#b9a98a');
        ctx.fillStyle='#3a2a16';ctx.fillRect(7,-72,50,72);
        for(const x of [9,33]){
          bands(ctx,x,-70,22,70,'#7a5a2c',-.2,6);
          for(let r=0;r<4;r++){ctx.strokeStyle='#d9b656';ctx.lineWidth=.6;ctx.strokeRect(x+3,-67+r*16.5,16,13);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(x+6,-64+r*16.5,10,8);}
        }
        ctx.fillStyle='#d9b656';ctx.fillRect(30,-40,1.2,8);ctx.fillRect(32.8,-40,1.2,8);
        goldPlaque(ctx,32,-74,38,7,'COURTROOM',4.5);
      });
    },
  },
  // Fraser's seated figures flanking the steps: `variant` is 'contemplation'
  // (a small figure of Justice in hand) or 'authority' (the tablet of laws).
  statue: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      const M='#d8d0bd', auth=prop?.variant==='authority';
      box(ctx,ox,oy,-.42,-.42,.84,.84,30,shade(M,-.04));
      box(ctx,ox,oy,-.46,-.46,.92,.92,4,shade(M,.05),30);
      const c=p(ox,oy,0,0), y=c.y-36;
      roundRect(ctx,c.x-9,y-36,18,22,2,shade(M,-.12));
      roundRect(ctx,c.x-7,y-30,14,18,3,M);
      roundRect(ctx,c.x-9,y-14,18,8,2,shade(M,.04));
      roundRect(ctx,c.x-9,y-8,5,8,1,shade(M,-.06));roundRect(ctx,c.x+4,y-8,5,8,1,shade(M,-.06));
      ball(ctx,c.x,y-35,4.2,M);
      if(auth){roundRect(ctx,c.x+6,y-30,4,14,.6,shade(M,-.1));ctx.fillStyle='#8b7a5a';ctx.font='bold 2.2px Georgia';ctx.fillText('LEX',c.x+6.3,y-22);stroke(ctx,[[c.x-10,y-28],[c.x-10,y-4]],shade(M,-.2),1.4);}
      else{roundRect(ctx,c.x+5,y-26,3,7,.6,shade(M,-.1));ball(ctx,c.x+6.5,y-27,1.4,M);roundRect(ctx,c.x-10,y-22,5,6,.6,shade(M,-.08));}
      face(ctx,ox,oy,-.42,.42,0,()=>goldPlaque(ctx,13.5,-17,24,6,auth?'AUTHORITY OF LAW':'CONTEMPLATION',2.5));
    },
  },

  // ---- Law Library ----------------------------------------------------------
  shelfstack: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy, prop) {
      box(ctx, ox, oy, -0.42, -0.2, 1.84, 0.4, 64, PAL.archiveGreen);
      const c = p(ox, oy, 0.5, 0.2);
      spines(ctx, c.x - 40, c.y - 52, 13, prop.x + prop.y);
      spines(ctx, c.x - 40, c.y - 36, 13, prop.x * 2 + 1);
      spines(ctx, c.x - 40, c.y - 20, 13, prop.y * 3 + 2);
    },
  },
  readingtable: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy) {
      box(ctx, ox, oy, -0.35, -0.25, 1.7, 0.5, 20, PAL.wood);
      const c = p(ox, oy, 0.5, 0);
      // banker's lamp
      ctx.fillStyle = PAL.brass; ctx.fillRect(c.x - 2, c.y - 34, 3, 9);
      ctx.fillStyle = PAL.archiveGreenLight;
      ctx.beginPath(); ctx.ellipse(c.x, c.y - 35, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.parchment;
      ctx.fillRect(c.x - 24, c.y - 26, 13, 8); ctx.fillRect(c.x + 10, c.y - 25, 13, 8);
    },
  },
  pedestal: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      box(ctx, ox, oy, -0.22, -0.22, 0.44, 0.44, 34, PAL.marble);
      const c = p(ox, oy, 0, 0);
      const g = 0.35 + Math.sin(t * 2) * 0.12;
      ctx.fillStyle = `rgba(217,182,86,${g})`;
      ctx.beginPath(); ctx.arc(c.x, c.y - 44, 16, 0, Math.PI * 2); ctx.fill();
      // the rare authority: a fat glowing tome
      ctx.fillStyle = PAL.burgundy; ctx.fillRect(c.x - 9, c.y - 48, 18, 7);
      ctx.fillStyle = PAL.parchment; ctx.fillRect(c.x - 8, c.y - 50, 16, 3);
    },
  },

  // ---- Apartment -------------------------------------------------------------
  coffeemachine: {
    w: 1, h: 1, solid: true, hitTest:cabinetHit(-20,11,-57,11),
    draw(ctx, ox, oy, prop, t) {
      credenza(ctx, ox, oy, -.32, -.3, .64, .6, 28, '#7a5a3f', 1);
      const owned = typeof prop.owned === 'function' ? prop.owned() : true;
      const c = p(ox, oy, 0, 0);
      if (owned) {
        // Espresso machine: steel body, portafilter, cup and drip tray.
        box(ctx, ox, oy, -.2, -.22, .36, .4, 20, '#8c949b', 29);
        box(ctx, ox, oy, -.21, -.23, .38, .42, 2, '#c1c7cc', 49);
        face(ctx, ox, oy, -.2, .18, 29, () => {
          roundRect(ctx, 1.5, -18, 8.5, 6, .8, '#2a2f35'); ctx.fillStyle = '#7fd0a0'; ctx.fillRect(3, -16.5, 2, 1); ctx.fillStyle = '#e6a64a'; ctx.fillRect(6, -16.5, 2, 1);
          roundRect(ctx, 3, -11, 6, 2, .6, '#1e2328'); stroke(ctx, [[9, -10], [13, -9]], '#1e2328', 1.3);
          roundRect(ctx, 1, -2.5, 10, 2, .4, '#3a3f45');
          ctx.fillStyle = '#f1ece0'; ctx.fillRect(4, -6.5, 4, 4); ctx.fillStyle = '#6b4529'; ctx.fillRect(4.3, -6.2, 3.4, 1);
        });
        ctx.fillStyle = `rgba(243,233,210,${0.28 + Math.sin(t * 3) * 0.12})`;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(c.x - 2 + Math.sin(t * 2 + i) * 2, c.y - 40 - i * 5 - (t * 6 % 5), 2.2 - i * .4, 0, Math.PI * 2); ctx.fill(); }
      } else {
        // Before the upgrade: a kettle and a jar of instant coffee.
        ctx.fillStyle = '#5b6168'; ctx.beginPath(); ctx.ellipse(c.x - 4, c.y - 34, 6, 6, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#7c838b'; ctx.beginPath(); ctx.ellipse(c.x - 5.5, c.y - 35.5, 3, 3, 0, 0, Math.PI*2); ctx.fill();
        stroke(ctx, [[c.x - 9, c.y - 37], [c.x - 4, c.y - 43], [c.x + 1, c.y - 37]], '#2b2b33', 1.2);
        ctx.fillStyle = '#e8dcc0'; ctx.fillRect(c.x + 5, c.y - 37, 6, 8); ctx.fillStyle = '#6b4529'; ctx.fillRect(c.x + 5, c.y - 39, 6, 2); ctx.fillStyle = '#b8912f'; ctx.fillRect(c.x + 5, c.y - 34, 6, 2);
      }
    },
  },
  wardrobe: {
    w: 1, h: 1, solid: true, hitTest:cabinetHit(-21,35,-101,18),
    draw(ctx, ox, oy, prop) {
      // Turn the armoire out from the kitchen wall.
      ctx.save();ctx.translate(ox+5,oy+2);ctx.scale(-.9,1);ctx.translate(-ox,-oy);
      for(const u of [-.37,.26])for(const v of [-.51,.4]) {
        box(ctx,ox,oy,u,v,.12,.12,8,'#421d0e');
        box(ctx,ox,oy,u,v,.12,.12,1.4,'#d09a49',2);
      }
      box(ctx,ox,oy,-.42,-.58,.84,1.16,5,'#63351b',6);
      box(ctx,ox,oy,-.38,-.54,.76,1.08,68,'#643014',11);
      box(ctx,ox,oy,-.4,-.56,.8,1.12,2,'#b57a3d',79);
      box(ctx,ox,oy,-.43,-.6,.86,1.2,4,'#683216',81);
      box(ctx,ox,oy,-.45,-.62,.9,1.24,1.2,'#a6632d',85);
      surface(ctx,ox,oy,-.45,-.62,86.3,()=>{
        ctx.fillStyle=litGradient(ctx,0,0,29,40,'#84481d',.22,-.22);ctx.fillRect(0,0,28.8,39.6);
        ctx.strokeStyle='#efb57799';ctx.lineWidth=.65;ctx.strokeRect(1,1,26.8,37.5);
        for(let j=3;j<27;j++)stroke(ctx,[[j,2],[j+Math.sin(j),17],[j,37]],j%2?'#31110944':'#ffcd8233',.45);
      });
      face(ctx,ox,oy,-.38,.54,11,()=>{
        ctx.strokeStyle='#c282486b';ctx.lineWidth=.8;ctx.strokeRect(2,-65,20,62);
        ctx.strokeStyle='#341409';ctx.strokeRect(3,-64,18,60);
        for(let i=0;i<17;i++){
          ctx.beginPath();ctx.moveTo(i+4,-63);ctx.quadraticCurveTo(i+Math.cos(i)*3+4,-39,i+4,-5);
          ctx.strokeStyle=i%3?'#fda75c14':'#18090745';ctx.stroke();
        }
      });
      faceU(ctx,ox,oy,.39,.54,11,()=>{
        const walnut=ctx.createLinearGradient(0,-61,4,0);
        walnut.addColorStop(0,'#a7652e');walnut.addColorStop(.35,'#7d3716');walnut.addColorStop(1,'#48200e');
        roundRect(ctx,0,-68,34.6,68,1,'#34170a');
        for(const x of [0,32]){
          ctx.fillStyle='#bf8744';ctx.fillRect(x,-67,2,66);
          ctx.fillStyle='#703716';ctx.fillRect(x+1,-66,1,64);
        }
        if(prop.expanded?.()){
          ctx.fillStyle='#1b110e';ctx.fillRect(2,-66,30,55);
          stroke(ctx,[[2,-62],[32,-62]],'#f6c977',1.6);
          ['#42445a','#702330','#9c8159','#1e3649','#274d43'].forEach((color,i)=>{
            const x=5+i*5.5;
            stroke(ctx,[[x,-62],[x,-58],[x-3,-55],[x+3,-55],[x,-58]],'#ffcf84',.85);
            roundRect(ctx,x-3,-55,6.2,35,2,color);
            stroke(ctx,[[x-2,-53],[x,-43],[x+2,-53]],'#eedbb9',.95);
            stroke(ctx,[[x-2,-42],[x-2,-22]],'#ffffff44',.7);
          });
        }else for(const x of [2.4,17.4]){
          ctx.fillStyle=walnut;ctx.fillRect(x,-66,14.5,55);
          for(const [y,h] of [[-63,31],[-29,15]]){
            roundRect(ctx,x+1.8,y,11,h,2,'#371709');
            roundRect(ctx,x+2.6,y+1,9.4,h-2,2,walnut);
            stroke(ctx,[[x+2,y+1],[x+2,y+h],[x+13,y+h]],'#eab360',.65);
          }
          const handle=x<10?15.2:19.2;
          roundRect(ctx,handle-1,-43,2,11,1,'#4d210d');
          stroke(ctx,[[handle,-42],[handle,-33]],'#ffcf70',1.4);
        }
        roundRect(ctx,2.4,-10,29.3,9,1,walnut);
        for(const x of [9,24])roundRect(ctx,x,-6.5,2.4,2.4,1.2,'#ffd277');
      });
      ctx.restore();
    },
  },
  kitchenette: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy, prop) {
      const nice = typeof prop.nice === 'function' ? prop.nice() : false;
      credenza(ctx, ox, oy, -.4, -.3, 1.8, .6, 28, '#7d8a86', 3);
      box(ctx, ox, oy, -.43, -.33, 1.86, .66, 3, nice ? PAL.marble : '#c9c3b2', 26);
      // microwave
      box(ctx, ox, oy, .6, -.26, .62, .4, 15, '#d6d4cc', 29);
      face(ctx, ox, oy, .6, .14, 29, () => { roundRect(ctx, 1.5, -13, 13, 10, 1, '#1d2729'); roundRect(ctx, 16, -13, 3.5, 10, .5, '#8e938e'); ctx.fillStyle = '#7fd0a0'; ctx.fillRect(16.6, -12, 2.2, 1); });
      // ramen cup with chopsticks
      const r = p(ox, oy, -.05, .02);
      ctx.fillStyle = '#e7e0cf'; ctx.beginPath(); ctx.moveTo(r.x - 5, r.y - 39); ctx.lineTo(r.x + 5, r.y - 39); ctx.lineTo(r.x + 4, r.y - 30); ctx.lineTo(r.x - 4, r.y - 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b23a2e'; ctx.fillRect(r.x - 4.6, r.y - 36, 9.2, 2.4);
      ctx.fillStyle = '#d9b656'; ctx.beginPath(); ctx.ellipse(r.x, r.y - 39, 5, 1.8, 0, 0, Math.PI*2); ctx.fill();
      stroke(ctx, [[r.x - 1, r.y - 39], [r.x + 6, r.y - 48]], '#a97a52', .9); stroke(ctx, [[r.x + 1, r.y - 39], [r.x + 8, r.y - 47]], '#a97a52', .9);
      if (nice) { ctx.fillStyle = PAL.brass; ctx.fillRect(r.x + 20, r.y - 36, 4, 8); }
    },
  },
  stove: {
    w: 2, h: 1, solid: true,
    draw(ctx, ox, oy) {
      // Counter run with an inset range, oven door and a simmering pot.
      credenza(ctx, ox, oy, -.4, -.3, 1.8, .6, 30, '#6f7f7c', 3);
      box(ctx, ox, oy, -.43, -.33, 1.86, .66, 3, PAL.marble, 28);
      box(ctx, ox, oy, .45, -.28, .75, .58, 28, '#d9d6cd', 3);
      box(ctx, ox, oy, .44, -.29, .77, .6, 1.5, '#2b2b33', 30);
      face(ctx, ox, oy, .45, .3, 3, () => {
        roundRect(ctx, 2, -21, 20, 13, 1, '#2b2b33'); roundRect(ctx, 4, -19, 16, 9, 1, '#3e4a50');
        ctx.fillStyle = '#e6a64a33'; ctx.fillRect(4, -14, 16, 4);
        roundRect(ctx, 4, -23.5, 16, 1.2, .5, '#9aa0a4');
        for (const x of [4, 9, 14, 19]) { ctx.fillStyle = '#4b5155'; ctx.beginPath(); ctx.arc(x, -26, 1.1, 0, Math.PI*2); ctx.fill(); }
      });
      surface(ctx, ox, oy, .5, -.24, 31.5, () => {
        for (const [x, y] of [[5, 4], [16, 4], [5, 13], [16, 13]]) { ctx.strokeStyle = '#555d63'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI*2); ctx.stroke(); ctx.strokeStyle = '#7b8389'; ctx.lineWidth = .5; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI*2); ctx.stroke(); }
      });
      const pot = p(ox, oy, .67, -.15);
      ctx.fillStyle = '#9aa3a8'; ctx.fillRect(pot.x - 6, pot.y - 41, 12, 8);
      ctx.fillStyle = '#c4cbcf'; ctx.beginPath(); ctx.ellipse(pot.x, pot.y - 41, 6, 2.4, 0, 0, Math.PI*2); ctx.fill();
      stroke(ctx, [[pot.x + 6, pot.y - 39], [pot.x + 11, pot.y - 40]], '#2b2b33', 1.4);
      // cutting board with greens on the prep counter
      surface(ctx, ox, oy, -.3, -.2, 31.5, () => { roundRect(ctx, 0, 0, 16, 11, 1.5, '#b88a58'); for (const [x, y] of [[4,4],[7,6],[10,3],[11,7]]) { ctx.fillStyle = '#5f8d4e'; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI*2); ctx.fill(); } });
    },
  },
  // `stocked:()=>true` draws the office snack fridge: the door is propped open
  // on a shelf of fruit, yoghurt and a sandwich.
  fridge: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop) {
      const stocked = typeof prop?.stocked === 'function' ? prop.stocked() : false;
      box(ctx, ox, oy, -.32, -.28, .64, .56, 3, '#3a3d40');
      box(ctx, ox, oy, -.34, -.3, .68, .6, 56, '#dcdad3', 3);
      face(ctx, ox, oy, -.34, .3, 3, () => {
        stroke(ctx, [[1, -37], [20.8, -37]], '#9a958c', .9);
        stroke(ctx, [[1, -37.8], [20.8, -37.8]], '#ffffffaa', .5);
        roundRect(ctx, 17, -52, 1.6, 11, .8, '#8f8a80'); roundRect(ctx, 17, -34, 1.6, 15, .8, '#8f8a80');
        if (stocked) {
          // Open lower door: a lit interior with two shelves of snacks.
          ctx.fillStyle = '#eef3f2'; ctx.fillRect(1, -35, 15.5, 31);
          ctx.fillStyle = '#c9d2cf'; ctx.fillRect(1, -21, 15.5, 1); ctx.fillRect(1, -9, 15.5, 1);
          ctx.fillStyle = '#d64545'; ctx.beginPath(); ctx.arc(4, -24, 2.2, 0, Math.PI * 2); ctx.fill(); // apple
          ctx.fillStyle = '#e8b63c'; ctx.beginPath(); ctx.ellipse(9, -24, 3, 1.6, -.5, 0, Math.PI * 2); ctx.fill(); // banana
          ctx.fillStyle = '#f4efe3'; ctx.fillRect(12, -27, 3.5, 5); ctx.fillStyle = '#6e2436'; ctx.fillRect(12, -27, 3.5, 1.4); // yoghurt
          ctx.fillStyle = '#e9d2a2'; ctx.fillRect(2.5, -14, 7, 4); ctx.fillStyle = '#3f5d4b'; ctx.fillRect(2.5, -12.6, 7, 1); // sandwich
          ctx.fillStyle = '#5b87a6'; ctx.fillRect(11, -16, 4, 6); ctx.fillStyle = '#ffffff66'; ctx.fillRect(11.6, -15, 1, 4); // juice
          ctx.fillStyle = '#ffffff55'; ctx.fillRect(1, -35, 15.5, 2);
        } else {
          // a magnet-held note and a postcard
          ctx.fillStyle = '#f3e9d2'; ctx.fillRect(4, -30, 7, 8); pin(ctx, 7.5, -29.5, '#c0392b');
          ctx.fillStyle = '#5b87a6'; ctx.fillRect(6, -48, 6, 4.5); pin(ctx, 9, -48, '#b8912f');
        }
        ctx.fillStyle = '#ffffff22'; ctx.fillRect(1.5, -55, 2, 52);
      });
      if (stocked) {
        // The open door, swung toward the camera, with a sticky note on it.
        box(ctx, ox, oy, .3, .3, .36, .06, 32, '#d3d1ca', 3);
        face(ctx, ox, oy, .3, .36, 3, () => { ctx.fillStyle = '#f6e27a'; ctx.fillRect(2, -24, 6, 6); ctx.fillStyle = '#8b7a3a'; ctx.fillRect(3, -22, 4, .7); ctx.fillRect(3, -20, 3, .7); });
      }
    },
  },
  wallclock: {
    w: 1, h: 1, solid: false, noShadow: true,
    draw(ctx, ox, oy, prop, t) {
      // Drawn on the wall plane so the face foreshortens with the wall.
      face(ctx, ox, oy, 0, .5, 0, () => {
        const cx = -4, cy = -46;
        ctx.fillStyle = '#00000040'; ctx.beginPath(); ctx.arc(cx + 1, cy + 1.5, 10.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.woodDark; ctx.beginPath(); ctx.arc(cx, cy, 10.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.brass; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.parchment; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillStyle = PAL.ink; ctx.fillRect(cx + Math.cos(a) * 6.5 - .4, cy + Math.sin(a) * 6.5 - .4, i % 3 ? .7 : 1.2, i % 3 ? .7 : 1.2); }
        for(const [period,length,width] of [[720,4.5,1.3],[60,6.5,.9]]){
          const angle=viewMinute()/period*2*Math.PI-Math.PI/2;
          stroke(ctx,[[cx,cy],[cx+Math.cos(angle)*length,cy+Math.sin(angle)*length]],PAL.ink,width);
        }
        ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(cx, cy, .8, 0, Math.PI * 2); ctx.fill();
      });
    },
  },
  homedesk: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy) {
      box(ctx, ox, oy, -0.32, -0.28, 0.64, 0.56, 20, PAL.woodLight);
      const c = p(ox, oy, 0, 0);
      ctx.fillStyle = PAL.ink; ctx.fillRect(c.x - 6, c.y - 36, 12, 9);
      ctx.fillStyle = '#bcd8e8'; ctx.fillRect(c.x - 4, c.y - 34, 8, 5);
    },
  },
  plant: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop) {
      const seed=(prop.x*11+prop.y*3)%6;
      const pot=ctx.createLinearGradient(ox-13,oy,ox+13,oy);
      for(const [k,c] of [[0,'#552819'],[.23,'#be7142'],[.45,'#d48c58'],[.79,'#8a4127'],[1,'#401f17']])pot.addColorStop(k,c);
      ellipse(ctx,ox,oy,10,4,'#321d18');
      quad(ctx,ox-13,oy-20,ox+13,oy-20,ox+10,oy,ox-10,oy);
      ctx.fillStyle=pot;ctx.fill();
      ellipse(ctx,ox,oy,10,3,pot);ellipse(ctx,ox,oy-18,13.5,5,pot);
      ellipse(ctx,ox,oy-20,14,5.5,'#da915c');ellipse(ctx,ox,oy-20,12.5,4.5,'#32261d');
      if(texture('tropics'))PROPS.tropical.draw(ctx,ox,oy-18,{size:seed%2?74:82,variant:seed});
      else for(let i=0;i<12;i++)leaf(ctx,ox,oy-20,25+i*1.6,-.35-i*.21,i%2?'#4f8341':'#376340');
      ctx.save();ctx.beginPath();ctx.ellipse(ox,oy-19,14,5,0,0,Math.PI);ctx.lineWidth=2.4;ctx.strokeStyle=pot;ctx.stroke();ctx.restore();
    },
  },
  floorlamp: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      const c = p(ox, oy, 0, 0);
      const light = .32 + Math.sin(t * 1.3 + prop.x) * .03;
      glow(ctx, c.x, c.y - 56, 34, '246,220,154', light);
      ctx.fillStyle = '#2b2b33'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 1, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.brass; ctx.beginPath(); ctx.ellipse(c.x, c.y - 2.5, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(PAL.brass, -.1); ctx.fillRect(c.x - 1, c.y - 52, 2, 50);
      ctx.fillStyle = '#e9d9b0'; ctx.beginPath(); ctx.moveTo(c.x - 7, c.y - 66); ctx.lineTo(c.x + 7, c.y - 66); ctx.lineTo(c.x + 11, c.y - 50); ctx.lineTo(c.x - 11, c.y - 50); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d4c191'; ctx.beginPath(); ctx.moveTo(c.x, c.y - 66); ctx.lineTo(c.x + 7, c.y - 66); ctx.lineTo(c.x + 11, c.y - 50); ctx.lineTo(c.x, c.y - 50); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 50, 11, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    },
  },
  // Shannon's cabinets: `prop.game` is 'dash' (Briefcase Dash, burgundy) or
  // 'stack' (Paper Stack, green). Same chassis, different art and attract loop.
  // A blue table-tennis table: white lines, a net on two posts, two paddles.
  pingpong: {
    w:2,h:1,solid:true,
    draw(ctx,ox,oy) {
      for(const u of [-.3,1.18]){for(const v of [-.2,.1])box(ctx,ox,oy,u,v,.1,.1,26,'#3a3d42');box(ctx,ox,oy,u,-.1,.1,.2,2,'#3a3d42',14);}
      box(ctx,ox,oy,-.42,-.3,1.84,.6,3,'#1d4f8a',26);
      surface(ctx,ox,oy,-.42,-.3,29,()=>{
        const w=1.84*32,h=.6*32;
        ctx.strokeStyle='#f2f4f6';ctx.lineWidth=1;ctx.strokeRect(1,1,w-2,h-2);
        stroke(ctx,[[1,h/2],[w-1,h/2]],'#f2f4f6',.6);
      });
      surface(ctx,ox,oy,-.12,-.08,29.3,()=>{ctx.fillStyle='#b3362f';ctx.beginPath();ctx.ellipse(4,4,4.2,4.8,.3,0,Math.PI*2);ctx.fill();roundRect(ctx,6.5,7.5,2.4,6,.8,'#c69b64');});
      const b=p(ox,oy,.28,.2);ball(ctx,b.x,b.y-30.5,1.4,'#f4f1e6');
      for(const v of [-.37,.31])box(ctx,ox,oy,.47,v,.06,.06,8,'#3a3d42',29);
      faceU(ctx,ox,oy,.52,.31,29,()=>{
        ctx.fillStyle='rgba(235,238,240,.5)';ctx.fillRect(0,-6.5,21.8,6.5);
        for(let x=1;x<21.8;x+=1.6)stroke(ctx,[[x,-6.5],[x,0]],'rgba(30,40,60,.45)',.4);
        for(let y=-1.3;y>-6.5;y-=1.3)stroke(ctx,[[0,y],[21.8,y]],'rgba(30,40,60,.45)',.4);
        ctx.fillStyle='#f6f7f8';ctx.fillRect(0,-7.2,21.8,1.2);
      });
      surface(ctx,ox,oy,1.02,.1,29.3,()=>{ctx.fillStyle='#24262b';ctx.beginPath();ctx.ellipse(4,4,4.2,4.8,-.4,0,Math.PI*2);ctx.fill();roundRect(ctx,-.5,6.8,2.4,6,.8,'#c69b64');});
    },
  },
  // A squashy beanbag chair; `prop.color` overrides the plum default.
  beanbag: {
    w:1,h:1,solid:true,
    draw(ctx,ox,oy,prop) {
      const C=prop?.color||'#7a4b6e', c=p(ox,oy,0,0);
      const rgba=(amt,a)=>shade(C,amt).replace('rgb(','rgba(').replace(')',`,${a})`);
      const blob=(x,y,rx,ry,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
      blob(c.x,c.y+1,16,8.5,shade(C,-.28));              // squashed base
      blob(c.x-6,c.y-5,9.5,7,shade(C,-.08));              // left lobe
      blob(c.x+6,c.y-6,9.5,7.5,shade(C,-.14));            // right lobe
      blob(c.x,c.y-6,13.5,9,C);                           // body
      blob(c.x-3,c.y-11,8.5,4.2,shade(C,.1));             // sat-in top
      blob(c.x-2,c.y-10,5,2.4,shade(C,-.05));             // the dent
      for(const [x1,y1] of [[-13,-2],[-9,3],[9,3],[13,-3],[0,3]])stroke(ctx,[[c.x+x1,c.y+y1],[c.x-2,c.y-10]],rgba(-.22,.5),.7);
      stroke(ctx,[[c.x-11,c.y+2],[c.x-6,c.y+4],[c.x+2,c.y+4.5]],rgba(-.3,.45),.8);
      blob(c.x-7,c.y-9,3,1.5,rgba(.24,.65));              // highlight
    },
  },
  arcade: {
    w: 1, h: 1, solid: true,
    draw(ctx, ox, oy, prop, t) {
      // Upright cabinet facing the room: base, slanted control deck, screen and lit marquee.
      const stack = prop.game === 'stack';
      const body = stack ? '#1d3a2b' : '#3a1d27', side = stack ? '#2f6a4d' : '#6e2436';
      const c = p(ox, oy, 0, .2);
      for (const k of [1, .65]) { ctx.fillStyle = `rgba(${stack ? '233,196,106' : '120,220,180'},${(.08 + Math.sin(t * 4) * .015) * (1.4 - k)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 30 * k, 14 * k, 0, 0, Math.PI * 2); ctx.fill(); }
      box(ctx, ox, oy, -.3, -.4, .6, .66, 40, body);
      box(ctx, ox, oy, -.3, .26, .6, .12, 6, '#24141a', 36); // control deck lip
      box(ctx, ox, oy, -.3, -.4, .6, .5, 42, body, 40);
      box(ctx, ox, oy, -.32, -.42, .64, .62, 3, '#1b0f14', 82);
      // side art
      faceU(ctx, ox, oy, .3, .26, 0, () => {
        ctx.fillStyle = side; ctx.fillRect(1, -40, 19, 38);
        for (const [y, col] of [[-30, PAL.brass], [-24, '#d9b656'], [-18, '#3f8f6b']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(1, y); ctx.lineTo(20, y - 8); ctx.lineTo(20, y - 6); ctx.lineTo(1, y + 2); ctx.closePath(); ctx.fill(); }
      });
      faceU(ctx, ox, oy, .3, .1, 40, () => { ctx.fillStyle = side; ctx.fillRect(1, -40, 14, 38); ctx.fillStyle = '#5fbf95'; ctx.fillRect(4, -30, 3, 3); ctx.fillStyle = PAL.brassLight; ctx.fillRect(9, -20, 3, 3); });
      // coin door and kick plate
      face(ctx, ox, oy, -.3, .26, 0, () => {
        roundRect(ctx, 0, -5, 19.2, 5, 0, '#1b0f14');
        roundRect(ctx, 5, -30, 9, 16, 1, '#2b2b33'); ctx.strokeStyle = PAL.brass; ctx.lineWidth = .6; ctx.strokeRect(5.5, -29.5, 8, 15);
        for (const x of [7, 10.5]) { roundRect(ctx, x, -27, 1.6, 4, .4, '#c0392b'); ctx.fillStyle = '#f6dc9a'; ctx.fillRect(x + .4, -21, .8, .8); }
        ctx.fillStyle = PAL.parchment; ctx.font = 'bold 2.2px Verdana'; ctx.fillText('1 TOKEN', 5.6, -16);
      });
      // control panel: joystick and two buttons on the deck
      surface(ctx, ox, oy, -.3, .26, 42, () => {
        roundRect(ctx, 1, 0, 17, 3.6, .5, '#2b2b33');
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(11, 1.8, 1.1, 0, Math.PI * 2); ctx.arc(14.5, 1.8, 1.1, 0, Math.PI * 2); ctx.fill();
      });
      const j = p(ox, oy, -.18, .33);
      stroke(ctx, [[j.x, j.y - 43], [j.x + .5, j.y - 49]], '#1d1b1f', 1.2);
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(j.x + .5, j.y - 50, 2, 0, Math.PI * 2); ctx.fill();
      // screen with an attract-mode loop: the runner, or blocks dropping into a tray
      face(ctx, ox, oy, -.3, .1, 40, () => {
        roundRect(ctx, 1.4, -34, 16.6, 22, 1, '#0b0f12');
        if (stack) {
          ctx.fillStyle = '#5a4630'; ctx.fillRect(2.6, -32.6, 14.2, 19);
          ctx.fillStyle = '#2b2520'; ctx.fillRect(3.9, -32, 12, 18);
          const cols = ['#f1e9d2', '#7a2534', '#24416b', '#d9b982', '#3f7a5c', '#5b6f8c'];
          const seed = prop.x * 3 + prop.y;
          for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) { if (((seed + row * 7 + col * 3) % 5) === 0 && row > 0) continue; ctx.fillStyle = cols[(row + col + seed) % cols.length]; ctx.fillRect(4 + col * 2, -16 - row * 2, 1.8, 1.8); }
          const phase = (t * .5) % 1, drop = Math.min(1, phase / .85);
          ctx.fillStyle = cols[Math.floor(t * .5) % cols.length];
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ctx.fillRect(8 + dx * 2, -31 + drop * 12 + dy * 2, 1.8, 1.8);
          if (phase > .9) { ctx.fillStyle = 'rgba(192,57,43,0.85)'; ctx.fillRect(4, -18, 11.8, 1.9); }
          ctx.fillStyle = '#ffffff14'; for (let y = -32.6; y < -13.6; y += 1.2) ctx.fillRect(2.6, y, 14.2, .4);
          ctx.fillStyle = '#ffffff1f'; ctx.beginPath(); ctx.moveTo(10, -32.6); ctx.lineTo(16.8, -32.6); ctx.lineTo(16.8, -26); ctx.closePath(); ctx.fill();
          return;
        }
        bands(ctx, 2.6, -32.6, 14.2, 19, '#203a5e', .14, 4);
        ctx.fillStyle = '#152536'; for (const [x, h] of [[3, 6], [6, 9], [10, 7], [13, 10]]) ctx.fillRect(x, -17.5 - h, 3, h);
        ctx.fillStyle = '#5a7c49'; ctx.fillRect(2.6, -17.5, 14.2, 3.9);
        const phase = (t * .6) % 1, cat = 16 - phase * 15;
        ctx.fillStyle = '#7ac74f'; for (let i = 0; i < 3; i++) ctx.fillRect(cat + i * 1.2, -19, 1.1, 1.4);
        const jump = Math.max(0, Math.sin(Math.min(1, Math.max(0, (phase - .45) / .3)) * Math.PI)) * 5;
        ctx.fillStyle = '#1f3a5f'; ctx.fillRect(6, -22.5 - jump, 1.8, 4); ctx.fillStyle = '#f2d6b3'; ctx.fillRect(6.2, -24 - jump, 1.4, 1.4);
        ctx.fillStyle = '#e6a64a'; const fx = 15 - ((t * .45) % 1) * 12; ctx.fillRect(fx, -28 + Math.sin(t * 6) * 1, 1.6, 1.2);
        ctx.fillStyle = '#ffffff14'; for (let y = -32.6; y < -13.6; y += 1.2) ctx.fillRect(2.6, y, 14.2, .4);
        ctx.fillStyle = '#ffffff1f'; ctx.beginPath(); ctx.moveTo(10, -32.6); ctx.lineTo(16.8, -32.6); ctx.lineTo(16.8, -26); ctx.closePath(); ctx.fill();
      });
      // illuminated marquee
      face(ctx, ox, oy, -.3, .1, 40, () => {
        const on = .85 + Math.sin(t * 5) * .08;
        roundRect(ctx, .5, -42, 18.2, 7.4, .6, '#120a0e');
        ctx.fillStyle = `rgba(233,196,106,${on})`; ctx.fillRect(1.3, -41.3, 16.6, 6);
        ctx.fillStyle = body; ctx.font = 'bold 2.5px Verdana'; ctx.textAlign = 'center';
        ctx.fillText(stack ? 'PAPER' : 'BRIEFCASE', 9.6, -38.6); ctx.fillText(stack ? 'STACK' : 'DASH', 9.6, -35.9); ctx.textAlign = 'left';
      });
    },
  },
};

// The Judicial Dome's buildings live in their own module.
Object.assign(PROPS, BUILDINGS);

for(const [,key,,w] of EAST_LOTS)PROPS['bldg_'+key]={
  w,h:1,solid:true,noShadow:true,backdrop:true,draw(ctx,x,y){paintFacade(ctx,key,x,y,w);}
};
for(const [i,name] of ['saguaro','succulent'].entries())PROPS[name]={
  w:1,h:1,solid:true,draw(ctx,x,y){cutout(ctx,x,y,i+1,[113,78][i]);}
};

function wrapCopy(ctx,copy,x,y,w,step){
  let row='';
  for(const word of copy.split(' ')){
    if(row && ctx.measureText(row+' '+word).width>w){ctx.fillText(row,x,y);row='';y+=step;}
    row+=(row?' ':'')+word;
  }
  ctx.fillText(row,x,y);return y+step;
}
function wallDisplayHit(u,v,w,lift,h,left){
  return (renderer,prop,mx,my)=>{
    const pt=renderer.worldToScreen(prop.x+u,prop.y+v);
    const x=(mx-pt.x)/renderer.viewScale,y=(my-pt.y)/renderer.viewScale+lift+(left?.5:-.5)*x;
    return x>=-5&&x<=w+5&&y>=-h-5&&y<=4;
  };
}
function furniture(w,h,draw){return {w,h,solid:true,draw};}
function oak(ctx,x,y,w,h){
  for(const u of [0,w-.25])box(ctx,x,y,u-.32,-.27,.14,h-.4,27,'#674936');
  box(ctx,x,y,-.42,-.45,w-.1,h-.1,5,'#95633c',25);
  box(ctx,x,y,-.38,-.42,w-.18,h-.17,1,'#d7ad78',30);
}
Object.assign(PROPS,{
  visitorchair:{...PROPS.clientchair,solid:false},
  float:{w:1,h:1,solid:false,noShadow:true,draw(ctx,x,y,prop,t){
    ctx.save();ctx.translate(x,y);ctx.strokeStyle='#d5f8f9';ctx.beginPath();ctx.ellipse(0,0,12,5,0,0,Math.PI*2);ctx.stroke();
    ctx.translate(0,Math.sin(t*3)*1.3);ctx.fillStyle='#fff4cf';ctx.fillRect(-2,-11,4,12);ctx.fillStyle='#e35f42';ctx.fillRect(-3,-9,6,6);ctx.restore();
  }},
    tier:furniture(2,1,(ctx,x,y,prop)=>{
    const rise=prop.level*5;
    box(ctx,x,y,-.48,-.42,2,.95,4+rise,'#745439');
    for(const u of [0,1]){
      box(ctx,x,y,u-.39,-.3,.78,.76,14,'#966941',4+rise);
      box(ctx,x,y,u-.39,.22,.78,.17,24,'#264144',16+rise);
      box(ctx,x,y,u-.44,-.48,.9,.36,4,'#d2a669',25+rise);
    }
  }),
  projection:{
    w:13,h:1,solid:false,noShadow:true,
    draw(ctx,x,y){
      face(ctx,x,y,-.33,-.49,39,()=>{
        const screen=ctx.createRadialGradient(200,-110,6,200,-100,225);
        screen.addColorStop(0,'#fffef3');screen.addColorStop(1,'#c3d2d8');
        ctx.fillStyle='#141f2a';ctx.fillRect(-6,-194,413,197);
        ctx.fillStyle=screen;ctx.fillRect(0,-187,401,184);
        ctx.fillStyle='#214456';ctx.font='bold 11px Verdana';ctx.fillText('UNIVERSITY OF MARS    /    ETHICS & SALES    •    01',21,-163);
        ctx.font='bold 31px Georgia';ctx.fillText('The missing mugs',20,-124);
        ctx.font='16px Verdana';ctx.fillText('Earth    →    Mars     /     120 pieces',22,-94);
        ctx.fillStyle='#975135';ctx.fillRect(21,-81,355,2);
        ctx.fillStyle='#132b3a';ctx.font='18px Georgia';ctx.fillText('A    Ship by carrier from Earth.',22,-52);
        ctx.fillText('B    Deliver to the Mars dock.',22,-22);
        ctx.fillStyle='#53575a';ctx.fillRect(-12,-202,426,9);
      });
    },
    hitTest:wallDisplayHit(-.33,-.49,401,39,202,false),
  },
  lq_desk:{
    ...PROPS.discovery,
    draw(ctx,x,y,prop,t){
      if(prop.kiosk)return drawLobbyKiosk(ctx,x+32,y+8,prop.plate);
      // Broader than the observatory console so the longer names remain legible.
      ctx.save();ctx.translate(x+16,y+8);ctx.scale(1.32,1.12);
      PROPS.discovery.draw(ctx,-16,-8,prop,t);
      ctx.restore();
    },
    hitTest(renderer,prop,mx,my){
      const pt=renderer.worldToScreen(prop.x+.5,prop.y);
      if(prop.kiosk){
        const y=(my-pt.y)/renderer.viewScale;
        return y>=-86 && y<12 && Math.abs((mx-pt.x)/renderer.viewScale-16)<60;
      }
      const dx=(mx-pt.x)/(renderer.viewScale*1.32),dy=(my-pt.y)/(renderer.viewScale*1.12);
      // Remove the perspective slope to follow the display down to its nameplate.
      return dy>=-94+dx*.5&&dy<17+dx*.5&&Math.abs(dx-4)<(dy<-42?39:51);
    },
  },
  worktop:furniture(2,1,(ctx,x,y,prop,t)=>{
    oak(ctx,x,y,2,1);
    if(prop.style==='files'){
      for(let i=0;i<5;i++)box(ctx,x,y,.08+i*.04,-.28,.66,.54,1.4,i%2?'#ffeaca':'#a24e38',32+i*1.4);
    }else{
      box(ctx,x,y,.24,-.13,.2,.1,10,'#36485b',32);
      box(ctx,x,y,-.06,-.14,.87,.08,17,'#24485c',39);
      box(ctx,x,y,.04,.08,.7,.25,1,'#546677',32);
      const lamp=p(x,y,1,-.06);
      glow(ctx,lamp.x,lamp.y-35,5,'99,248,177',.8);
      if(prop.style==='sales'){
        ctx.save();ctx.strokeStyle='#203240';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+33,y-29,7,Math.PI,2*Math.PI);ctx.stroke();
        for(const u of [25,39])ctx.fillStyle='#425672',ctx.fillRect(x+u,y-32,4,8);ctx.restore();
      }
    }
    if(prop.plate)goldPlaque(ctx,x+14,y-17,80,19,prop.plate,11);
  }),
  visiting:furniture(3,1,(ctx,x,y)=>{
    oak(ctx,x,y,3,1);box(ctx,x,y,.35,-.18,.75,.52,1,'#e1ddc8',32);
    box(ctx,x,y,-.25,-.3,2.6,.09,1,'#e8dfc2',33);
  }),
  boardtable:furniture(5,2,(ctx,x,y,prop)=>{
    oak(ctx,x,y,5,2);box(ctx,x,y,0,0,4,1,1,'#264747',32);
    for(const u of [0,1.8,3.3])box(ctx,x,y,u,.27,.6,.52,1.5,'#f7e6cb',34);
    if(!prop.ring)return;
    ctx.save();ctx.strokeStyle='#ffe9b1';ctx.shadowBlur=12;ctx.shadowColor='#fadc93';ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(x+50,y-118,113,33,.25,0,2*Math.PI);ctx.stroke();ctx.restore();
  }),
  market:furniture(5,1,(ctx,x,y,prop,t)=>{
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    face(ctx,x,y,-.44,.5,28,()=>{
      ctx.fillStyle='#bc985a';ctx.fillRect(-4,-114,167,118);
      ctx.fillStyle='#152738';ctx.fillRect(0,-110,159,110);
      ctx.font='bold 10px Verdana';ctx.fillStyle='#ffdf97';ctx.fillText('MSE · MARS',10,-93);
      for(const [i,row] of marketPrices(reduced?0:t).entries()){
        const v=-69+24*i;
        ctx.fillStyle=row.up?'#99ffcf':'#ff9875';ctx.fillText(row.name,8,v);ctx.fillText((row.up?'▲':'▼')+row.value,62,v);
        stroke(ctx,row.points.map((value,j)=>[116+4*j,v-4+(Number(row.value)-value)]),row.up?'#99ffcf':'#ff9875',1.2);
      }
    });
  }),
  hifi_tower:furniture(1,1,drawTower),
  regulatory_console:{
    w:1,h:3,solid:true,
    hitTest(renderer,prop,mx,my){
      // Undo the screen's slope about the center of this three-tile console.
      const origin=renderer.worldToScreen(prop.x,prop.y+1);
      const u=(mx-origin.x)/renderer.viewScale, v=(my-origin.y)/renderer.viewScale+u*.5;
      return v < -44 ? v >= -106 && Math.abs(u+8)<=49 : v>=-44 && v<=12 && Math.abs(u)<=57;
    },
    draw(ctx,x,y,prop,t){
      box(ctx,x,y,-.35,-.31,.7,2.62,4,'#0d1a25');
      box(ctx,x,y,-.32,-.25,.64,2.5,2,'#64f3f2',4);
      box(ctx,x,y,-.3,-.23,.6,2.46,24,'#254257',6);
      faceU(ctx,x,y,.31,2.2,6,()=>{
        for(let i=0;i<25;i++){
          ctx.fillStyle=i%2?'#163142':'#10212f';
          ctx.fillRect(1+i*3,-22,1.7,21);
        }
      });
      box(ctx,x,y,-.44,-.43,.88,2.86,1.6,'#edb76d',30);
      box(ctx,x,y,-.5,-.49,1,2.98,4,'#162e43',31.6);
      surface(ctx,x,y,-.04,.42,36,()=>{
        ctx.fillStyle='#04101c';ctx.fillRect(0,0,13,40);
        ctx.fillStyle='#9cfff0';
        for(let i=0;i<4;i++)for(let k=0;k<12;k++)ctx.fillRect(1+i*3,1+k*3.2,1.6,2);
        ctx.fillStyle='#729fb4';ctx.fillRect(3,-10,7,6);
      });
      box(ctx,x,y,-.35,.8,.16,.4,8,'#635446',36);
      faceU(ctx,x,y,-.25,2.44,42,()=>drawConsoleScreen(ctx,prop.interact,t));
    },
  },
  regulatory_wall:{
    w:13,h:1,solid:false,noShadow:true,backdrop:true,
    hitTest:wallDisplayHit(0,.51,384,18,216,false),
    draw(ctx,x,y,prop,t,atlas){
      face(ctx,x,y,0,.51,18,()=>drawMapWall(ctx,t,atlas));
    },
  },
  meeting_wall:{
    w:1,h:10,solid:false,noShadow:true,backdrop:true,
    draw(ctx,x,y,prop,t){
      const fixed=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const pages=Math.ceil(MEETINGS.length/5), page=fixed?0:Math.floor(t/9)%pages;
      faceU(ctx,x,y,.51,9,19,()=>{
        ctx.translate(0,-186);
        frame(ctx,0,0,288,186,6,'#466159');
        ctx.fillStyle='#03120e';ctx.fillRect(0,0,288,186);
        ctx.strokeStyle='#42cb86';ctx.lineWidth=1;ctx.strokeRect(1,1,286,184);
        ctx.fillStyle='#103728';ctx.fillRect(3,3,282,32);
        ctx.font='bold 18px monospace';ctx.fillStyle='#97ffbc';
        ctx.fillText('> LQ ARCHIVE',12,25);
        ctx.font='bold 12px monospace';ctx.textAlign='right';
        ctx.fillText('LQ-AI  //  0'+(page+1)+'/0'+pages,276,23);ctx.textAlign='left';
        ctx.fillStyle='#65bd8b';ctx.font='bold 11px monospace';
        ctx.fillText('DATE          WEEKLY COMMITTEE',13,51);
        ctx.font='bold 14px monospace';
        for(const [i,record] of MEETINGS.slice(page*5,page*5+5).entries()){
          const y=71+i*21;
          ctx.fillStyle='#52ec91';ctx.fillText(record.date,13,y);
          ctx.fillStyle=record.topic==='Canceled'?'#89ac9a':'#b1ffca';
          ctx.fillText(record.topic,106,y,172);
        }
        ctx.fillStyle='#53fe97';ctx.font='bold 12px monospace';
        ctx.fillText('$ open minutes',13,176);
        if(fixed||t%1.2<.8)ctx.fillRect(120,166,7,11);
        ctx.fillRect(168,171,105*(fixed?1:t%9/9),2);
        ctx.fillStyle='#89ffae09';
        for(let i=3;i<184;i+=3)ctx.fillRect(3,i,282,1);
      });
    },
    hitTest:wallDisplayHit(.51,9,288,19,186,true),
  },
  newswire:{
    w:1,h:11,solid:false,noShadow:true,
    draw(ctx,x,y,prop,t){
      const fixed=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const index=fixed?0:Math.floor(t/9)%LQ_STORIES.length;
      const [section,date,title,summary]=LQ_STORIES[index];
      faceU(ctx,x,y,.52,10.85,26,()=>{
        ctx.translate(0,-194);
        ctx.fillStyle='#080f18';ctx.fillRect(-6,-6,352,206);
        const g=ctx.createLinearGradient(0,0,340,194);
        g.addColorStop(0,'#183c59');g.addColorStop(1,'#06141e');
        ctx.fillStyle=g;ctx.fillRect(0,0,340,194);
        ctx.fillStyle='#b92239';ctx.fillRect(0,0,340,31);
        ctx.fillStyle='#fff';ctx.font='bold 17px Verdana';ctx.fillText('MBC',12,22);
        ctx.font='bold 12px Verdana';ctx.fillText('LEGALQUANTS    /    '+section.toUpperCase(),75,21);
        ctx.textAlign='right';ctx.fillText((index+1)+' / '+LQ_STORIES.length,329,21);ctx.textAlign='left';
        ctx.save();
        ctx.beginPath();ctx.rect(0,32,340,162);ctx.clip();
        if(!fixed)ctx.translate(0,160*Math.max(0,1-t%9/.43)**3);
        ctx.fillStyle='#f4fdff';ctx.font='bold 20px Georgia';
        const bottom=wrapCopy(ctx,title,14,59,314,22);
        ctx.fillStyle='#b7d8e7';ctx.font='12px Verdana';
        wrapCopy(ctx,summary,14,bottom+4,312,15);
        ctx.restore();
        ctx.fillStyle='#62e8c6';ctx.font='bold 10px Verdana';ctx.fillText(date.toUpperCase(),14,181);
        ctx.textAlign='right';ctx.fillText('OPEN STORY  ›',325,181);
        ctx.fillRect(0,191,340*(fixed?1:(t%9)/9),3);
      });
    },
    hitTest:wallDisplayHit(.52,10.85,340,26,194,true),
  },
  newsdesk:furniture(4,1,(ctx,x,y,prop)=>{
    box(ctx,x,y,-.4,-.4,3.8,.85,34,'#254059');box(ctx,x,y,-.45,-.45,3.9,.95,4,'#9ec6d6',34);
    box(ctx,x,y,.36,.18,2.45,.03,1,'#b8ecfc',36);
    if(prop.live)glow(ctx,x+41,y-33,7,'255,55,36',.95);
    face(ctx,x,y,-.5,-1.9,0,()=>{ctx.fillStyle='#adebff22';ctx.fillRect(0,-118,150,118);
      ctx.strokeStyle='#b0e8f3aa';ctx.strokeRect(0,-118,150,118);});
  }),
  studio_cam:furniture(1,1,(ctx,x,y,prop)=>{
    if(prop.rail){
      for(const k of [-8,8])stroke(ctx,[[x-54,y-27+k],[x+54,y+27+k]],'#9babb1',3);
      for(const u of [-12,12])box(ctx,x+u,y+u/2,-.14,-.28,.28,.56,4,'#1d2f40');
    }
    for(const u of [-13,0,13])stroke(ctx,[[x,y-38],[x+u,y]],'#425363',3);
    box(ctx,x,y,-.25,-.4,.5,.76,15,'#1d2f40',33);box(ctx,x,y,-.2,.15,.42,.18,9,'#84aabc',37);
    box(ctx,x,y,-.15,-.22,.28,.31,4,prop.live?'#fa5135':'#402229',49);
    if(prop.live)glow(ctx,x,y-49,10,'255,77,37',.8);
    face(ctx,x,y,-.38,.28,13,()=>{
      ctx.fillStyle='#0c1b28';ctx.fillRect(0,-21,24,17);
      ctx.fillStyle='#c6edf8';
      for(let i=0;i<3;i++)ctx.fillRect(3,-18+4*i,i===2?10:18,1.5);
    });
  }),
});

// Wall displays share their drawing coordinates with their pointer tests.
function pubFrame(left,top,width,height,brass) {
  return {w:1,h:1,solid:false,noShadow:true,
    hitTest(renderer,prop,mx,my){
      const o=renderer.worldToScreen(0,0),dx=(mx-o.x)/(renderer.viewScale*renderer.aspect)-left;
      const dy=(my-o.y)/renderer.viewScale-top-dx*.46;
      return dx>=0&&dx<=width&&dy>=0&&dy<=height;
    },
    draw(ctx,x,y,prop){
      ctx.save();ctx.transform(1,.46,0,1,left,top);
      ctx.fillStyle='#2a160d';ctx.fillRect(0,0,width,height);
      ctx.strokeStyle='#b78239';ctx.lineWidth=2;ctx.strokeRect(2,2,width-4,height-4);
      const g=ctx.createLinearGradient(0,0,width,height);
      g.addColorStop(0,'#b77a37');g.addColorStop(.45,'#ffdf8b');g.addColorStop(1,'#9f6729');
      ctx.fillStyle=brass?g:'#133630';ctx.fillRect(4,4,width-8,height-8);
      ctx.textAlign='center';ctx.fillStyle=brass?'#421f0e':'#f6da95';ctx.font='bold 10px Georgia';
      ctx.fillText(brass?'SHANNON’S':'Billable Hours',width/2,20,width-11);
      ctx.font='bold 7px Georgia';
      const lines=brass?['David M. Shannon','1955 – 2019','✦','Over Counsel’s','Strongest Objections']:
        (prop.entries?.length?prop.entries.slice(0,4).map(row=>row.name+'   '+Math.floor(row.billableMs/60000)+'m'):['Hall of Fame','No runs yet']);
      lines.forEach((line,i)=>ctx.fillText(line,width/2,32+i*8,width-12));
      ctx.restore();
    }};
}
// The fanlight and pilasters sit in the same wall plane as the threshold.
function attorneysDoor(ctx,x,y,prop) {
  face(ctx,x,y,1,.5,0,()=>{
    const wood=ctx.createLinearGradient(0,-94,5,0);
    wood.addColorStop(0,'#491d0e');wood.addColorStop(.4,'#903e20');wood.addColorStop(1,'#461e13');
    ctx.fillStyle='#27120b';ctx.fillRect(-39,-106,78,107);
    // Amber fanlight with a bronze sunburst.
    for(const [r,c] of [[38,'#33190c'],[35,'#bd7530'],[33,'#351a0d'],[29,'#eca253'],[27,'#5f331d']]){
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,-101,r,Math.PI,2*Math.PI);ctx.fill();
    }
    for(let i=1;i<10;i++){
      const a=Math.PI*i/10;
      stroke(ctx,[[0,-101],[27*Math.cos(a),-101-27*Math.sin(a)]],i%2?'#f7c36d':'#be7933',1.25);
    }
    glow(ctx,0,-106,26,'255,174,63',.58);
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      // Recessed door panels, bevels, hardware and fluted jambs.
      ctx.fillStyle=wood;ctx.fillRect(1,-88,28,87);
      for(const [top,h] of [[-84,44],[-35,29]]){
        ctx.fillStyle='#391409';ctx.fillRect(4,top,22,h);
        ctx.strokeStyle='#ebaa5b';ctx.lineWidth=.8;ctx.strokeRect(4,top,22,h);
        ctx.fillStyle=wood;ctx.fillRect(6,top+2,18,h-4);
        ctx.strokeStyle='#b57438';ctx.strokeRect(8,top+4,14,h-8);
      }
      roundRect(ctx,2,-51,5,17,2,'#74380f');
      for(const v of [-48,-37])ellipse(ctx,4.5,v,2.3,2.3,'#fed276');
      stroke(ctx,[[4.5,-48],[4.5,-37]],'#ffdf89',2);
      ctx.fillStyle=wood;ctx.fillRect(30,-91,10,91);
      for(const u of [31,34,37])stroke(ctx,[[u,-90],[u,-9]],'#de9a4a',1);
      for(const v of [-91,-9]){
        ctx.fillStyle='#7e3816';ctx.fillRect(29,v,12,9);
        ctx.fillStyle='#e4a450';ctx.fillRect(29,v+1,12,1.5);
      }
      glow(ctx,43,-66,22,'255,172,60',.56);
      roundRect(ctx,39,-76,8,19,2,'#53260b');
      roundRect(ctx,40,-74,6,14,2,'#ffba56');
      roundRect(ctx,41,-73,4,12,2,'#fff3bf');
      ctx.restore();
    }
    goldPlaque(ctx,0,-98,84,17,prop.plate,9.2);
    ctx.fillStyle='#d9a259';ctx.fillRect(-40,-2,80,2);
  });
}
function liftGate(ctx,x,y,prop){
  const w=86;
  face(ctx,x,y,1,.5,0,()=>{
    ctx.translate(-w/2,0);ctx.fillStyle='#352117';ctx.fillRect(-6,-114,w+12,115);
    const gold=ctx.createLinearGradient(0,0,w/2,0);
    ['#a06a28','#fceaaa','#daab54','#99642c'].forEach((c,i)=>gold.addColorStop(i/3,c));
    for(const u of [0,w/2]){
      ctx.fillStyle=gold;ctx.fillRect(u+1,-92,w/2-2,92);
      ctx.strokeStyle='#76501f';ctx.lineWidth=1.3;
      for(const [top,h] of [[-87,50],[-31,25]])ctx.strokeRect(u+5,top,w/2-10,h);
    }
    ctx.fillStyle='#ffdc85';ctx.fillRect(-5,-95,w+10,2);
    ctx.beginPath();ctx.arc(w/2,-96,19,Math.PI,2*Math.PI);ctx.fill();
    for(let i=0;i<5;i++){
      const a=i*Math.PI/5+.32;
      ctx.fillStyle=i===prop.floor-1?'#ad3b19':'#402311';ctx.font='bold 7px Georgia';
      ctx.fillText(i+1,w/2-2-Math.cos(a)*15,-94-Math.sin(a)*15);
    }
    const a=(prop.floor-1)*Math.PI/5+.32;
    stroke(ctx,[[w/2,-96],[w/2-Math.cos(a)*10,-96-Math.sin(a)*10]],'#6b2817',2);
    ctx.fillStyle='#442b1c';ctx.fillRect(w+6,-57,9,18);
    ellipse(ctx,w+10,-49,3,3,'#ffdf79');
  });
}

Object.assign(PROPS,{
  dedication:pubFrame(21,-139,88,80,true),
  barboard:pubFrame(322,9,82,77,false),
  entry:{w:3,h:1,solid:false,noShadow:true,draw:attorneysDoor},
  dome_lift:{w:3,h:1,solid:true,noShadow:true,draw:liftGate},
  barcounter:furniture(3,1,registryDesk),
  visitor_ledger:{w:1,h:1,solid:true,draw:visitorLedger,
    hitTest(renderer,prop,mx,my){
      const pt=renderer.worldToScreen(prop.x,prop.y);
      const u=(mx-pt.x)/renderer.viewScale,v=(my-pt.y)/renderer.viewScale;
      return (Math.abs(u)<=46&&v>=-75&&v<=-15)||(Math.abs(u)<=25&&v>=-15&&v<=9)
        ||(u>=32&&u<=54&&v>=-95&&v<=-56);
    },
  },
  pooltable:furniture(1,1,(ctx,x,y)=>{
    ellipse(ctx,x,y,12,6,'#542f13');
    ellipse(ctx,x,y-2,11,5,'#eab863');
    ellipse(ctx,x,y-3,9,4,'#a35e31');
    stroke(ctx,[[x,y],[x,y-24]],'#cd9755',6);
    stroke(ctx,[[x-2,y-3],[x-2,y-24]],'#ffeaa7',1.3);
    const rim=ctx.createLinearGradient(x-18,0,x+18,0);
    for(const [d,c] of [[0,'#502a14'],[.3,'#ffca6a'],[.6,'#733b1c'],[1,'#49270c']])rim.addColorStop(d,c);
    ellipse(ctx,x,y-21,18,8,rim);ellipse(ctx,x,y-24,18,8,'#986340');ellipse(ctx,x,y-24,16.5,7.1,'#f0d298');
    for(const side of [-1,1]){
      const u=x+side*7;
      ellipse(ctx,u,y-24,5,2,'#835523bc');
      roundRect(ctx,u-4,y-37,8,13,2,'#b9fcffbd');
      roundRect(ctx,u-3.5,y-34,7,10,2,side<0?'#ff7851':'#fcaf3d');
      ellipse(ctx,u,y-34,3.5,1.8,'#fcd698');
      stroke(ctx,[[u-2.5,y-35],[u-2.5,y-26]],'#fffce4b0',1);
      stroke(ctx,[[u,y-33],[u+side*2,y-41],[u+side*6,y-43]],'#faf1cd',1.3);
      ellipse(ctx,u-side*3,y-37,3,3,'#80b94d');
    }
  }),
  poolbed:furniture(2,1,poolLounger),
  villaCabana:furniture(2,2,villaCabana),
  villaReader:{
    w:2,h:1,solid:true,
    hitTest(renderer,prop,mx,my){
      const at=renderer.worldToScreen(prop.x,prop.y);
      const x=(mx-at.x)/renderer.viewScale,y=(my-at.y)/renderer.viewScale;
      return (x>=-24&&x<=43&&y-x*.5>=-27&&y-x*.5<=12) ||
        (x>=-11&&x<=46&&y>=-60&&y<=-10);
    },
    draw(ctx,x,y){
      table(ctx,x,y,2,1,'#5f341e',26);
      // Teal reading tablet with gilded frame, on an angled brass stand.
      surface(ctx,x,y,-.2,-.29,30,()=>roundRect(ctx,0,0,42,20,3,'#17403e'));
      box(ctx,x,y,.18,-.07,.4,.18,8,'#ce9b59',30);
      face(ctx,x,y,-.17,.03,33,()=>{
        ctx.transform(1,0,.24,1,0,0);
        roundRect(ctx,-1,-26,36,26,2.3,'#e5ab59');
        roundRect(ctx,0,-25,34,24,1.8,'#112938');
        for(const u of [3,17]){
          roundRect(ctx,u,-22,13.8,18,1.4,'#fff4cb');
          for(let i=0;i<5;i++)roundRect(ctx,u+2,-17+i*2,10-i%3,.7,.3,'#3e676a');
          roundRect(ctx,u+2,-20,7,1,.4,'#b47730');
        }
      });
      face(ctx,x,y,-.32,.44,26,()=>goldPlaque(ctx,26,3,47,11,'Library',7));
      const lamp=p(x,y,1.14,-.15);
      glow(ctx,lamp.x,lamp.y-47,20,'255,187,74',.55);
      ellipse(ctx,lamp.x,lamp.y-31,5,2,'#7d4c15');
      stroke(ctx,[[lamp.x,lamp.y-31],[lamp.x,lamp.y-49]],'#d7a45a',1.8);
      ellipse(ctx,lamp.x,lamp.y-46,7,3.2,'#fff4cd');
      ellipse(ctx,lamp.x,lamp.y-48,7,4.6,'#0c6a54');
      ellipse(ctx,lamp.x,lamp.y-50,5,1.8,'#4caa7f');
    },
  },
  villaBar:furniture(2,1,(ctx,x,y)=>{
    credenza(ctx,x,y,-.42,-.39,1.85,.73,31,'#57311c',3);
    box(ctx,x,y,-.45,-.42,1.91,.79,2,'#cfa660',30);
    box(ctx,x,y,-.45,-.42,1.91,.79,2,'#f0d9af',32);
    const tray=p(x,y,.05,-.04);
    ellipse(ctx,tray.x,tray.y-34,15,6,'#844f22');
    ellipse(ctx,tray.x,tray.y-35,15,6,'#eeb365');
    bottle(ctx,tray.x-10,tray.y-35,'#164f35',16);
    bottle(ctx,tray.x-4,tray.y-38,'#258b8d',18);
    bottle(ctx,tray.x+1,tray.y-34,'#8b4129',12);
    for(const dx of [8,15]){
      roundRect(ctx,tray.x+dx,tray.y-42,5,10,1,'#b1f3ffba');
      roundRect(ctx,tray.x+dx,tray.y-39,5,6,1,'#f8a12d');
      ellipse(ctx,tray.x+dx+2,tray.y-41,2.2,2.2,'#ffde5f');
    }
    const vase=p(x,y,1.13,-.18);
    for(let i=0;i<6;i++){
      const u=vase.x+12*Math.cos(3.7*i),v=vase.y-62+8*Math.sin(3.7*i);
      stroke(ctx,[[vase.x,vase.y-43],[u,v]],'#496634',1.5);
      leaf(ctx,vase.x,vase.y-46,14,-.42-i*.44,i%2?'#23705f':'#458058');
      for(let j=0;j<5;j++)ball(ctx,u+Math.cos(j*1.257)*3,v+Math.sin(j*1.257)*3,2.6,i%2?'#f16045':'#fff1c2');
      ball(ctx,u,v,1.5,'#ffa522');
    }
    ellipse(ctx,vase.x,vase.y-41,6,8,'#197981');
    ellipse(ctx,vase.x-1.5,vase.y-43,2,4.5,'#86d6bf');
    roundRect(ctx,vase.x-5,vase.y-49,10,2,1,'#dea557');
  }),
  seal:furniture(3,1,(ctx,x,y)=>{
    face(ctx,x,y,1,.5,95,()=>{
      glow(ctx,0,0,81,'255,179,71',.52);
      for(const [r,c] of [[43,'#e8b155'],[40,'#201a19'],[32,'#bf8b44'],[31,'#5c281e']])ellipse(ctx,0,0,r,r,c);
      ctx.textAlign='center';ctx.fillStyle='#ffde94';ctx.font='32px Georgia';ctx.fillText('⚖',0,7);
      ctx.font='bold 8px Georgia';ctx.fillText('STATE BAR',0,19);ctx.fillText('OF MARS',0,28);
      for(const u of [-109,109]){glow(ctx,u,0,44,'255,188,90',.65);ctx.fillStyle='#ffe2a6';ctx.fillRect(u-4,-13,8,26);}
    });
  }),
  clipping:furniture(3,1,(ctx,x,y)=>{
    face(ctx,x,y,-.45,.5,64,()=>{
      ctx.fillStyle='#633920';ctx.fillRect(-4,-61,104,75);ctx.fillStyle='#ffeacd';ctx.fillRect(0,-57,96,67);
      ctx.fillStyle='#241a12';ctx.textAlign='center';ctx.font='bold 12px Georgia';ctx.fillText('Preet Bharara',48,-41);
      ctx.font='italic 9px Georgia';ctx.fillText('Mars v. Moneybags',48,-27,91);
      for(let i=0;i<6;i++)for(const k of [7,51])ctx.fillRect(k,-19+4*i,35-(i%3)*3,1);
    });
  }),
  cell:furniture(3,3,(ctx,ox,oy)=>{
    // The back edge is flush with the wall. Draw from the front row of the solid footprint.
    const {x,y}=p(ox,oy,0,2);
    for(const u of [-.45,2.45]){
      box(ctx,x,y,u,-2.5,.1,2.9,17,'#465362');
      box(ctx,x,y,u,-2.5,.1,2.9,6,'#5c7383',88);
      for(let i=0;i<8;i++)box(ctx,x,y,u,-2.45+i*.38,.075,.07,74,'#85949d',16);
    }
    for(const z of [0,89])box(ctx,x,y,-.48,.32,3,.12,6,'#363e4a',z);
    for(let i=0;i<=8;i++)box(ctx,x,y,-.46+i*.365,.32,.055,.075,90,'#a3b0ac');
    for(const u of [.26,1.71])box(ctx,x,y,u,.37,.11,.1,88,'#495566');
    for(const z of [10,79])box(ctx,x,y,.26,.37,1.56,.1,4,'#566574',z);
    box(ctx,x,y,1.53,.42,.29,.12,13,'#d6984b',31);
    face(ctx,x,y,1.53,.55,38,()=>{
      ellipse(ctx,4,-1,1.7,1.7,'#372219');
      stroke(ctx,[[4,0],[4,3]],'#372219',1.6);
    });
  }),
  terminal:{w:3,h:1,solid:true,
    hitTest(renderer,prop,mx,my){
      // Project the elevated screen and the front of its own stand, even at phone zoom.
      const pt=renderer.worldToScreen(prop.x+1,prop.y);
      const u=(mx-pt.x)/renderer.viewScale,v=(my-pt.y)/renderer.viewScale-u*.5;
      return (Math.abs(u)<=43&&v>=-101&&v<=-29)||(Math.abs(u)<60&&v>=-48&&v<=16);
    },
    draw(ctx,x,y,prop){
      const schedule=prop.interact.action==='production_schedule';
      oak(ctx,x,y,3,1);
      box(ctx,x,y,.74,-.18,.25,.15,20,'#25303d',31);
      face(ctx,x,y,-.15,0,43,()=>{
        roundRect(ctx,-4,-54,82,57,3,'#596a77');
        roundRect(ctx,-2,-52,78,53,2,schedule?'#10252c':'#102831');
        ctx.textAlign='center';ctx.fillStyle='#b5ffee';
        if(schedule){
          for(const [i,w] of [36,26,40,33].entries()){
            const v=-44+i*9;
            ctx.fillStyle='#f4c381';ctx.fillRect(9,v,4,4);
            ctx.fillStyle='#97decf';ctx.fillRect(19,v,w,2);
            ctx.fillStyle='#4d9390';ctx.fillRect(19,v+3,w*.72,1);
            ctx.fillRect(61,v,6,2);
          }
        }else{
          ctx.font='23px Georgia';ctx.fillText('⚖',37,-23);
          ctx.font='bold 8px Verdana';ctx.fillText('NEW JUDGE',37,-8);
        }
      });
      box(ctx,x,y,.47,.19,1,.3,2,'#537880',31);
      if(schedule)face(ctx,x,y,-.42,.46,16,()=>goldPlaque(ctx,46,0,90,26,['Production','Schedule'],10.6));
    }
  },
  assembly:furniture(3,1,(ctx,x,y,prop,t)=>{
    const stage=prop.stage,v=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:t;
    box(ctx,x,y,-.48,-.45,3,.94,17,'#394657');
    box(ctx,x,y,-.48,-.45,3,.94,2,'#87e7e0',17);
    const progress=Math.min(1,Math.max(0,(Math.sin(v*1.6-stage*1.8)+.65)*.8));
    const gap=1-progress;
    ctx.save();ctx.translate(x+32,y-5);ctx.scale(1.4,1.4);
    const [u,b]=[[5+gap*20,-11],[14+gap*17,-48],[0,-78-gap*19]][stage];
    const base=[34,-4],joint=[40,-46+gap*6],wrist=[u+5,b-6];
    stroke(ctx,[base,joint,wrist],'#172736',7);
    stroke(ctx,[base,joint,wrist],'#d89938',4);
    for(const j of [base,joint,wrist]){ellipse(ctx,...j,4,4,'#3d535a');ellipse(ctx,...j,2,2,'#b5eee2');}
    drawAssemblyJudge(ctx,stage,gap);
    stroke(ctx,[[u+6,b-6],[u+1,b-6],[u-2,b-3]],'#abc4ce',1.8);
    if(progress>.96)glow(ctx,u,b,11,'99,255,216',.9);
    ctx.restore();
    face(ctx,x,y,-.5,.48,18,()=>{ctx.fillStyle='#9eeaff12';ctx.fillRect(0,-110,96,110);ctx.strokeStyle='#c5f7ff7a';ctx.strokeRect(0,-110,96,110);});
  }),
});
PROPS.market.noShadow=true;

Object.assign(PROPS,{
  tropical:furniture(1,1,(ctx,x,y,prop)=>{
    const sheet=texture('tropics');
    if(!sheet)return;
    const w=sheet.width/3,h=sheet.height/2,i=prop.variant,size=prop.size;
    ctx.drawImage(sheet,(i%3)*w,Math.floor(i/3)*h,w,h,x-size/2,y-size*.89,size,size);
  }),
  neon:{w:1,h:1,solid:false,noShadow:true,draw(ctx,x,y,prop,t){
    ctx.save();ctx.transform(1,-.46,0,1,x+13,y-93);
    neon(ctx,t,prop.welcomeUntil>t);ctx.restore();
  }},
  degree:{w:1,h:1,solid:true,draw(ctx,x,y,prop){
    ctx.save();ctx.translate(x,y);
    for (const u of [-12,12]) stroke(ctx,[[u,3],[0,-56]],'#63361c',3);
    ctx.transform(.51,.19,0,.57,0,-39);diploma(ctx,prop.name());ctx.restore();
  }},
  aquarium:{w:1,h:2,solid:true,draw(ctx,x,y,prop,t){
    box(ctx,x,y,-.38,-.43,.76,1.87,25,'#442a29');
    box(ctx,x,y,-.4,-.45,.8,1.91,3,'#cf9e59',25);
    box(ctx,x,y,-.34,-.4,.63,1.82,39,'#147185',28);
    ctx.save();ctx.transform(.6,-.3,0,.65,x-7,y-36);
    aquarium(ctx,t,prop.fish());ctx.restore();
  }},
  lot:{w:3,h:3,solid:false,noShadow:true,
    hitTest(renderer,prop,mx,my){
      const center=renderer.worldToScreen(prop.x,prop.y);
      const u=(mx-center.x)/renderer.viewScale,v=(my-center.y)/renderer.viewScale;
      if(prop.built?.() || prop.owned?.()){
        const roof=prop.built?.() ? -231+Math.abs(u)*.35 : -80;
        return Math.abs(u)<=115 && v>=roof && v<=Math.max(80-Math.abs(u)*.39,u>=-62&&u<=71?67:0);
      }
      return (Math.abs(u)<=38&&v>=-35&&v<=8)||Math.abs(u)/2+Math.abs(v-32)<=48;
    },
    draw(ctx,x,y,prop){
      if(prop.built?.() || prop.owned?.())return drawVillas(ctx,x,y,!!prop.built?.());
      const corners=[[-.45,-.45],[2.45,-.45],[2.45,2.45],[-.45,2.45],[-.45,-.45]].map(([i,j])=>p(x,y,i,j));
      ctx.save();ctx.fillStyle='#ce835854';ctx.beginPath();
      corners.forEach(({x,y})=>ctx.lineTo(x,y));ctx.fill();ctx.setLineDash([5,4]);
      stroke(ctx,corners.map(pt=>[pt.x,pt.y]),'#ffdb97',2);ctx.restore();
      for(const pt of corners){ctx.fillStyle='#fff1d3';ctx.fillRect(pt.x-2,pt.y-18,4,18);ctx.fillStyle='#ce6044';ctx.fillRect(pt.x-2,pt.y-16,4,7);}
      ctx.save();ctx.translate(x,y+32);
      ctx.fillStyle='#452c21';ctx.fillRect(-3,-55,6,55);ctx.fillRect(-37,-65,74,42);
      goldPlaque(ctx,0,-44,72,40,['Redacre','FOR SALE'],12);ctx.restore();
    },
  },
  cactus:furniture(1,1,(ctx,x,y,prop)=>{
    if(drawFoliage(ctx,x,y,prop.variant===1?'barrel':'pear'))return;
    ctx.save();ctx.translate(x,y);
    if(prop.variant===1){
      for(const [u,v,r] of [[-13,-7,10],[9,-13,17],[-6,-4,8]]){
        ellipse(ctx,u,v,r,r*1.15,'#4d7945');
        for(let i=-2;i<=2;i++){ctx.beginPath();ctx.ellipse(u,v,Math.abs(i)*r*.38+1,r,0,0,Math.PI*2);ctx.strokeStyle='#b6c077';ctx.stroke();}
        ellipse(ctx,u,v-r,4,3,'#f48940');
      }
    }else{
      for(const [u,v] of [[0,-9],[-11,-23],[6,-28],[13,-45],[-21,-38],[1,-50]]){
        ellipse(ctx,u,v,9,13,'#316251');ellipse(ctx,u+1,v-1,7,12,'#79a75a');
        for(const d of [-4,3])ellipse(ctx,u+d,v+d,1,1,'#ffecbb');
        if(v<-32)ellipse(ctx,u,v-11,4,4,'#ef6684');
      }
    }
    ctx.restore();
  }),
});
