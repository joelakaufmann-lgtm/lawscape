// Natural Earth coastlines shared by the physical wall and the research panel.
import { WORLD_OUTLINES } from '../data/world-outlines.js';

export const pins = {
  US:[-98,39], CA:[-107,56], GB:[-2,54], EU:[12,48], AU:[134,-25], SG:[104,1],
};
const project=([lon,lat])=>[4*(lon+180),4*(86-lat)];
const offsets={CA:[-66,-29],US:[-72,25],GB:[-72,-36],EU:[50,-28],SG:[-66,26],AU:[52,36]};
const links=[['CA','GB',99],['US','EU',103],['EU','SG',135],['SG','AU',84],['US','AU',-266]];
export const arcs=links.map(([start,end,height])=>{
  const [x,y]=project(pins[start]),[tx,ty]=project(pins[end]);
  return 'M'+x+' '+y+' Q'+((x+tx)/2)+' '+((y+ty)/2-height)+' '+tx+' '+ty;
});
let land, atlas;
function paths(){
  return land??=Object.entries(WORLD_OUTLINES).map(([code,outline])=>[code,new Path2D(outline)]);
}

export function marketAt(canvas,x,y){
  const ctx=canvas.getContext('2d');
  for(const [code,position] of Object.entries(pins)){
    const [cx,cy]=project(position);
    const [dx,dy]=offsets[code];
    if(Math.hypot(x-cx,y-cy)<18 || (Math.abs(x-cx-dx)<=23 && Math.abs(y-cy-dy)<=16))return code;
  }
  return paths().find(([,path])=>ctx.isPointInPath(path,x,y,'evenodd'))?.[0] || null;
}

function circle(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
}
function ground(ctx,w,h){
  const sea=ctx.createRadialGradient(720,270,10,720,270,800);
  sea.addColorStop(0,'#103a4a');sea.addColorStop(.65,'#0a2036');sea.addColorStop(1,'#070f21');
  ctx.fillStyle=sea;ctx.fillRect(0,0,w,h);
  // The same registration marks align both displays.
  ctx.strokeStyle='#64cddf27';ctx.lineWidth=1;ctx.beginPath();
  for(let x=0;x<w;x+=120){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=104;y<h;y+=120){ctx.moveTo(0,y);ctx.lineTo(w,y);}
  ctx.stroke();
  ctx.fillStyle='#87e0fa45';
  for(let x=0;x<w;x+=30)for(let y=14;y<h;y+=30)ctx.fillRect(x,y,1.5,1.5);
  ctx.strokeStyle='#6bf0e888';ctx.setLineDash([3,12]);ctx.beginPath();
  ctx.moveTo(0,344);ctx.lineTo(w,344);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#a9f9f480';
  for(let x=0;x<w;x+=12){
    const tick=x%120===0?12:4;
    ctx.fillRect(x,0,2,tick);ctx.fillRect(x,h-tick,2,tick);
  }
  // A faint hexagonal mesh only appears on the land.
  const tile=document.createElement('canvas');tile.width=24;tile.height=14;
  const t=tile.getContext('2d');t.strokeStyle='#bcfff926';
  t.stroke(new Path2D('M0 7H4L8 0H16L20 7H24M4 7L8 14H16L20 7'));
  const mesh=ctx.createPattern(tile,'repeat');
  const green=ctx.createLinearGradient(0,0,200,h);
  green.addColorStop(0,'#286084');green.addColorStop(.45,'#30a1a4');
  green.addColorStop(.8,'#57c5b3');green.addColorStop(1,'#5273a2');
  ctx.lineWidth=1.65;
  for(const [,path] of paths()){
    ctx.fillStyle=green;ctx.fill(path,'evenodd');
    ctx.fillStyle=mesh;ctx.fill(path,'evenodd');
    ctx.strokeStyle='#071d30';ctx.stroke(path);
  }
}
let base;
export function drawAtlas(canvas,country){
  const width=canvas.width=1440,height=canvas.height=600;
  const ctx=canvas.getContext('2d');
  if(!base){
    base=document.createElement('canvas');base.width=width;base.height=height;
    ground(base.getContext('2d'),width,height);
  }
  ctx.drawImage(base,0,0);
  const region=paths().find(([code])=>code===country)?.[1];
  if(region){
    ctx.save();ctx.fillStyle='#ffbf67';ctx.strokeStyle='#ffeda8';ctx.lineWidth=2;
    ctx.shadowColor='#ffa053';ctx.shadowBlur=18;
    ctx.fill(region,'evenodd');ctx.stroke(region);ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle='#acfff1bf';ctx.lineWidth=2;ctx.setLineDash([5,6]);
  ctx.shadowColor='#43f7e2';ctx.shadowBlur=6;
  for(const d of arcs)ctx.stroke(new Path2D(d));
  ctx.restore();
  for(const [code,position] of Object.entries(pins)){
    const [x,y]=project(position), chosen=country===code;
    const color=chosen?'#fffde2':'#ffcc80';
    const [dx,dy]=offsets[code],lx=x+dx,ly=y+dy;
    ctx.strokeStyle='#ffdf99';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(lx,ly);ctx.stroke();
    ctx.fillStyle='#07172dec';ctx.fillRect(lx-23,ly-16,46,32);
    ctx.fillStyle=color;ctx.font='bold 23px monospace';ctx.textAlign='center';ctx.fillText(code,lx,ly+8);
    circle(ctx,x,y,chosen?24:19,'#ffd99c44');circle(ctx,x,y,chosen?16:12,'#071933');
    circle(ctx,x,y,chosen?10:7,color);
    if(chosen){
      ctx.strokeStyle=color;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(x,y,23,0,Math.PI*2);ctx.stroke();
    }
  }
}

// Never rebuild all the geographic paths in the game render loop.
export function wallAtlas(){
  if(!atlas){
    atlas=document.createElement('canvas');
    drawAtlas(atlas);
    atlas.pins=pins;
  }
  return atlas;
}
