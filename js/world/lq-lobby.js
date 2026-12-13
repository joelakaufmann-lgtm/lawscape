import { texture } from '../engine/habitat.js';

function founder(title, portrait, x, y, standAt) {
  return {type:'founder', title, portrait, x,y,
    interact:{label:'Read plaque · '+title,action:'read_plaque',standAt}};
}

export const LQ_LOBBY = {
  id:'lq_lobby', name:'LQ HQ — Founders’ Lobby', walls:'graphite', w:17,h:17,
  spawn:{x:13,y:13},light:{pool:'78,226,156',poolAlpha:.13,dark:.28},
  // The far wall and both plinths sit on the same marble course.
  tile(x,y){return x+y<12 || x+y>31 || Math.abs(x-y)>14 ? 'x':'m';},
  props:[
    founder('Jamie Tso','jamie-tso',3,9,{x:6,y:10}),
    founder('Raymond Sun','raymond-sun',9,3,{x:10,y:6}),
  ],
  portals:[
    {x:6,y:6,station:'↑ Stairs · Ask LQ-AI',label:'Climb the stairs to the Observatory',to:'lq_hq',dest:{x:6,y:9}},
    {x:15,y:15,label:'Leave LQ HQ — The Judicial Dome',to:'street',dest:{x:59,y:6}},
  ],
  npcs:[],
};

// Alternate grid axes on the straight marble aisle. Elsewhere use normal A*.
export function aislePath(x,y,dest) {
  if(x!==y||dest.x!==dest.y)return null;
  const path=[], step=Math.sign(dest.x-x);
  while(x!==dest.x){
    x+=step;path.push({x,y});
    y+=step;path.push({x,y});
  }
  return path;
}

export const FOUNDER = {
  w:3,h:3,solid:true,
  draw(ctx,x,y,prop){
    ctx.save();
    ctx.translate(x,y+52);
    const art=texture(prop.portrait);
    ctx.fillStyle='#02191199';
    ctx.beginPath();ctx.ellipse(0,-8,85,18,0,0,Math.PI*2);ctx.fill();
    if(art){
      ctx.save();
      ctx.scale(1,-.44);ctx.globalAlpha=.13;
      ctx.drawImage(art,0,art.height*.7,art.width,art.height*.3,-110,-99,220,99);
      ctx.restore();
      ctx.drawImage(art,-110,-330,220,330);
    } else {
      ctx.fillStyle='#0b4234';ctx.fillRect(-69,-44,138,40);
      ctx.strokeStyle='#dfbc68';ctx.strokeRect(-69,-44,138,40);
      ctx.font='bold 14px Georgia';ctx.fillStyle='#fff0be';ctx.textAlign='center';ctx.fillText(prop.title,0,-19);
    }
    ctx.restore();
  }
};

// Return steps descend from the front edge of the Observatory.
export function drawLQLanding(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  // Project the stair treads onto the same plane as the gold floor inlay.
  ctx.transform(1,.5,0,1,0,0);
  const rail=ctx.createLinearGradient(-44,0,18,0);
  rail.addColorStop(0,'#945e28');rail.addColorStop(.48,'#ffdb83');rail.addColorStop(1,'#9b6528');
  for(let i=0;i<5;i++){
    const x=-18-i*6,v=4+i*12;
    ctx.fillStyle='#082721';ctx.fillRect(x,v,36,8);
    ctx.fillStyle='#457665';ctx.beginPath();ctx.moveTo(x,v);ctx.lineTo(x+36,v);
    ctx.lineTo(x+42,v-6);ctx.lineTo(x+6,v-6);ctx.fill();
    ctx.fillStyle=rail;ctx.fillRect(x,v,36,1.45);
  }
  ctx.restore();
}

// Draw the staircase at the foot of the brass doors, in world coordinates.
export function drawLQStairs(ctx) {
  ctx.save();
  ctx.translate(0,147);
  const gold=ctx.createLinearGradient(-95,0,95,0);
  ['#8b551d','#ffde90','#b27728','#fff0be','#ae6d21'].forEach((c,i)=>gold.addColorStop(i/4,c));
  ctx.fillStyle='#020e0ac4';ctx.fillRect(-97,38,194,19);
  for(let i=0;i<7;i++){
    const y=7.5*i, w=66+i*5;
    const marble=ctx.createLinearGradient(0,y,0,y+8);
    marble.addColorStop(0,'#8cbaa1');marble.addColorStop(.45,'#38675a');
    marble.addColorStop(.5,'#104437');marble.addColorStop(1,'#001e1b');
    ctx.fillStyle=marble;ctx.fillRect(-w,y,2*w,8);
    ctx.fillStyle=gold;ctx.fillRect(-w,y+3,2*w,1.1);
  }
  for(const dir of [-1,1]){
    ctx.save();ctx.scale(dir,1);ctx.strokeStyle='#684517';ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(66,1);ctx.lineTo(66,-30);ctx.lineTo(96,16);ctx.lineTo(96,50);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='#ffe4a0';ctx.stroke();
    ctx.fillStyle='#ffe0a0';ctx.beginPath();ctx.arc(96,15,4,0,7);ctx.fill();ctx.restore();
  }
  ctx.restore();
}
