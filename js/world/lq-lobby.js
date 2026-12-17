import { LQ_PROGRAMS, FOUNDERS, HOLOGRAMS } from '../data/legalquants.js';
import { goldPlaque } from './signs.js';
import { texture } from '../engine/habitat.js';

function founder(portrait, x, y, standAt) {
  const {name:title}=FOUNDERS[portrait];
  return {type:'founder', title, portrait, x,y,
    interact:{label:'Read plaque · '+title,action:'read_plaque',standAt}};
}

function terminal(x,y,action,label=LQ_PROGRAMS[action][0]){
  const kiosk=action==='lq_assess'||action==='lq_join';
  return {type:'lq_desk',x,y,kiosk,plate:label,interact:{label,action,standAt:{x:x+1,y:y+1}}};
}
export const LQ_LANDING = {x:6,y:10,station:'Elevator',lift:true,label:'LQ HQ · Choose a floor',to:'lq_lobby',dest:{x:7,y:7}};

export const LQ_LOBBY = {
  id:'lq_lobby', name:'LQ HQ — Founders’ Lobby', walls:'graphite', w:17,h:17,
  spawn:{x:13,y:13},light:{pool:'78,226,156',poolAlpha:.13,dark:.28},
  // The far wall and both plinths sit on the same marble course.
  tile(x,y){return x+y<12 || x+y>31 || Math.abs(x-y)>14 ? 'x':'m';},
  props:[
    founder('jamie-tso',3,9,{x:6,y:10}),
    founder('raymond-sun',9,3,{x:10,y:6}),
    // Face the aisle, one kiosk below each plinth, clear of the inscriptions.
    terminal(7,14,'lq_assess'),
    terminal(13,8,'lq_join','Join Us'),
  ],
  portals:[
    {x:6,y:6,station:'Elevator',lift:true,label:'LQ HQ · Choose a floor',to:'lq_hq',dest:{x:6,y:9}},
    {x:15,y:15,label:'Leave LQ HQ — The Judicial Dome',to:'street',dest:{x:59,y:6}},
  ],
  npcs:[],
};

function floor(id,name,props){
  return {id,name,w:14,h:11,walls:'graphite',spawn:{x:6,y:9},
    tile(x,y){return id==='lq_lab'?'f':x>=3&&x<=10&&y>=3&&y<=8?'r':'w';},
    light:{pool:'98,236,191',poolAlpha:.15,dark:.32},
    props,npcs:[],portals:[{...LQ_LANDING}]};
}

export const LQ_LAB=floor('lq_lab','LQ HQ — LQ Laboratory',[
  terminal(3,6,'lq_review','Tabular review'),
  terminal(6,3,'lq_playbook','Playbooks'),
  terminal(10,6,'lq_routing','Model routing'),
  terminal(10,2,'lq_plugins','Astra for Law'),
  {type:'serverrack',kind:'gpu',x:1,y:2,label:'GPU'},
  {type:'serverrack',kind:'storage',x:1,y:4,label:'DATA'},
  {type:'plant',x:12,y:1},
]);

export const LQ_REGULATORY=floor('lq_regulatory','Ray’s Regulatory Room',[
  {type:'regulatory_wall',x:1,y:0,interact:{action:'regulatory_map',label:'Global Regulatory Map',standAt:{x:7,y:3}}},
  // The long axis follows the window. Read the screens from the center aisle.
  {type:'regulatory_console',x:2,y:3,interact:{action:'ray_guide',label:'AI contracts',standAt:{x:3,y:4}}},
  {type:'regulatory_console',x:2,y:7,interact:{action:'ray_profiles',label:'Profiles',standAt:{x:3,y:8}}},
  {type:'hifi_tower',x:12,y:4},
  {type:'hifi_tower',x:12,y:8},
]);

export const LQ_CONFERENCE=floor('lq_conference','LQ HQ — Conference Room',[
  {type:'meeting_wall',x:0,y:1,interact:{action:'meeting',label:'LQ Archive · Committee meetings',standAt:{x:2,y:6}}},
  {type:'boardtable',x:4,y:5},
  ...HOLOGRAMS.map((guest,index)=>({...guest,index,type:'committee'})),
  ...[4,6,8].flatMap(x=>[4,7].map(y=>({type:'clientchair',x,y,facing:y===7?'n':'s',
    interact:{action:'sit',label:'Sit at the conference table',standAt:{x,y:y===7?8:3}}}))),
  {type:'plant',x:2,y:1},{type:'plant',x:12,y:2},
]);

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
    }
    const {name,role}=FOUNDERS[prop.portrait];
    goldPlaque(ctx,0,-26,96,27,[name,role],10);
    ctx.restore();
  }
};

// The landing at the front edge of each upper floor opens the elevator.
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

// Both displays face the entrance so the text stays horizontal under the plaques.
export function drawLobbyKiosk(ctx,x,y,label){
  ctx.save();ctx.translate(x,y);
  const metal=ctx.createLinearGradient(-49,0,49,0);
  for(const [p,c] of [[0,'#0c2421'],[.16,'#40655b'],[.53,'#142e2a'],[.85,'#2e4b46'],[1,'#081512']])metal.addColorStop(p,c);
  function panel(w,y,h,r,color,stroke){
    ctx.beginPath();ctx.roundRect(-w/2,y,w,h,r);ctx.fillStyle=color;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.6;ctx.stroke();}
  }
  ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(0,3,63,11,0,0,Math.PI*2);ctx.fill();
  panel(104,-9,14,5,'#031410','#9d7940');
  panel(94,-16,16,4,metal,'#a68a4e');
  panel(80,-47,36,3,metal);
  panel(68,-21,2,1,'#8ee8c8');
  panel(122,-80,52,6,metal,'#d7b775');
  panel(114,-76,44,3,'#061f1b','#629685');
  ctx.textAlign='center';
  ctx.fillStyle='#83ddc1';ctx.font='bold 9px Arial';ctx.fillText('L Q   /   A C A D E M Y',0,-61,92);
  ctx.fillStyle='#fff4cc';ctx.font='bold 15px Arial';ctx.fillText(label,0,-41,104);
  ctx.restore();
}
