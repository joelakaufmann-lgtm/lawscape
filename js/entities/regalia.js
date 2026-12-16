// Draw at actor scale, including in the magnified Depot fitting mirror.
import { line, oval, polygon, rounded } from './robots.js';

function glint(ctx,x,y,r,color) {
  polygon(ctx,[[x,y-r],[x+.22*r,y-.24*r],[x+.8*r,y],[x+.22*r,y+.24*r],
    [x,y+r],[x-.22*r,y+.24*r],[x-.8*r,y],[x-.22*r,y-.24*r]],color);
}

export function stardust(ctx,x,y,age) {
  ctx.save();
  ctx.translate(x,y);
  ctx.shadowColor='#c38aff';ctx.shadowBlur=7;
  ctx.globalAlpha=1-age*age;
  for(let i=0;i<18;i++){
    const angle=i*2.4+age*2;
    const radius=16+22*age+4*Math.sin(i*5);
    glint(ctx,Math.cos(angle)*radius,Math.sin(angle)*7-92*age-i%4*6,
      (2+2*Math.sin(i+age*8))*(1-age*.5),i%3?'#ffe59a':'#d7caff');
  }
  ctx.restore();
}

export function wizardHat(ctx,x,t) {
  ctx.save();
  ctx.translate(x,-77);
  // The point folds to the back, above a row of embroidered stars.
  oval(ctx,0,.1,15.5,3.2,'#20163d');
  oval(ctx,0,-.8,15.6,2.9,'#7654bf');
  polygon(ctx,[[-10,0],[-6,-12],[-4,-19],[-13,-18],[-5,-25],[.5,-24],[5,-15],[10,0]],'#392675');
  polygon(ctx,[[-9,-2],[-5,-13],[-4,-19],[-10,-19],[-4,-23],[0,-22],[2,-15],[1,-10],[6,-2]],'#6542ad');
  polygon(ctx,[[-6,-22],[-3,-25],[.5,-24],[3,-19],[-.5,-21]],'#b999fd');
  line(ctx,[[9,-3],[4.5,-15],[.5,-24],[-5,-25],[-13,-18]],'#ae92ef',.75);
  line(ctx,[[-6,-11],[-2,-13],[3,-12]],'#392675',1);
  oval(ctx,-1,-16.6,2.7,2.8,'#ffe39a');
  oval(ctx,.1,-17.5,2.4,2.6,'#6542ad');
  for(const [u,v,r] of [[-4,-8,1.9],[3.4,-10,1.5],[.4,-21.8,1.1],[0,-6.8,1.2]])glint(ctx,u,v,r,'#fff4b9');
  polygon(ctx,[[-8.5,-6],[0,-4.6],[8.5,-6],[9.5,-2],[0,-.6],[-9.5,-2]],'#d5893d');
  line(ctx,[[-8.5,-5.7],[0,-4.4],[8.5,-5.7]],'#ffdd80',1.2);
  polygon(ctx,[[1,-3.1],[4,-6.5],[7,-3.1],[4,.3]],'#ffdf8e');
  polygon(ctx,[[2.1,-3.1],[4,-5.4],[5.9,-3.1],[4,-.8]],'#3ac7c9');
  line(ctx,[[-15.3,-1],[-10,.5],[0,1.5],[10,.5],[15.3,-1]],'#ffce70',1);
  glint(ctx,-12.7,-18.2,1.8+.5*Math.sin(3*t),'#fff3ae');
  ctx.restore();
}

export function flyingBroom(ctx,t) {
  ctx.save();
  ctx.translate(0,-33);
  ctx.rotate(-.22);
  // Carved shaft, brass finial and a bound fan of willow twigs.
  line(ctx,[[-24,0],[17,0],[28,-2],[33,-1]],'#4b241f',4.3);
  line(ctx,[[-24,-.6],[17,-.6],[28,-2.6],[33,-1.6]],'#c87638',2.7);
  line(ctx,[[-22,-1.4],[17,-1.4],[28,-3.4]],'#ffca71',.8);
  oval(ctx,33,-1.4,2.4,2.5,'#ffce77');
  oval(ctx,33.5,-1.8,1.4,1.5,'#5dd9d2');
  polygon(ctx,[[-16,-2],[-29,-7],[-40,-8],[-37,-3],[-44,1],[-39,4],[-42,10],[-28,8],[-16,2]],'#723d24');
  for(let i=-4;i<=4;i++){
    const tip = i*2 + Math.sin(t*4+i*.8);
    line(ctx,[[-17,i*.52],[-28,i*1.35],[-39-(i+4)%3*2,tip]],i%2?'#d8863c':'#ffbf5d',1.7);
  }
  rounded(ctx,-22,-4,6,8,1.6,'#593c9c');
  for(const u of [-22,-17]) line(ctx,[[u,-3.8],[u,3.8]],'#ffd77d',1.4);
  glint(ctx,-19.5,-.5,2,'#fff5bd');
  ctx.restore();
}

export function cowboyHat(ctx, x) {
  ctx.save();
  ctx.translate(x,-77);
  oval(ctx,0,0,13,2.6,'#724325');
  polygon(ctx,[[-8,0],[-6.5,-9],[-4.2,-11],[0,-9.7],[4.2,-11],[6.5,-9],[8,0]],'#fff1c9');
  polygon(ctx,[[-8,0],[-6.5,-9],[-4.2,-11],[-4,-5],[-1,0]],'#dab079');
  line(ctx,[[-5,-9],[0,-7.6],[5,-9]],'#cba875',.6);
  line(ctx,[[-7.2,-3.2],[0,-2.4],[7.2,-3.2]],'#5b453d',2.8);
  line(ctx,[[-7.2,-3.5],[0,-2.7],[7.2,-3.5]],'#ccd9de',1.5);
  oval(ctx,4.8,-3,1.3,1.5,'#fffcdd');
  oval(ctx,4.8,-3,.7,.9,'#3b948b');
  ctx.fillStyle='#f6d9a0';ctx.beginPath();
  ctx.moveTo(-14,-4);ctx.bezierCurveTo(-10,0,10,0,14,-4);
  ctx.bezierCurveTo(13,4,-13,4,-14,-4);ctx.fill();
  line(ctx,[[-14,-4],[-10,-2],[-5,-1.1],[5,-1.1],[10,-2],[14,-4]],'#fff4d4',1);
  ctx.restore();
}

export function vegasShades(ctx, x, t) {
  const gold='#ffc860';
  line(ctx,[[x-5.4,-72.7],[x-3,-73.1],[x+3,-73.1],[x+5.4,-72.7]],gold,.8);
  for (const dx of [-2.4,2.4]) {
    const u=x+dx;
    rounded(ctx,u-2.4,-74,4.8,4,1.4,gold);
    rounded(ctx,u-1.97,-73.6,3.94,3.15,1.1,'#491867');
    rounded(ctx,u-1.8,-72,3.6,1.4,.65,'#ab53dd');
    const glint=u+Math.sin(t*2)*.64;
    line(ctx,[[glint-.8,-71.6],[glint+.2,-73.1]],'#f6ceff',.55);
  }
}

export function boot(ctx, x, y) {
  ctx.save();ctx.translate(x,y);
  rounded(ctx,-2.8,-1.2,3.6,2.6,.4,'#3a2418');
  polygon(ctx,[[-3.3,-14],[0,-12.7],[3,-14],[2,-4],[5.8,-2.1],[5.2,.3],[-2.8,-.1]],'#773a20');
  polygon(ctx,[[-.5,-11.8],[2.4,-13],[1.5,-3.3],[5.3,-1.8],[.4,-1.5]],'#a85b2c');
  line(ctx,[[-3,-13.9],[0,-12.5],[2.9,-13.9]],'#e7c494',.75);
  line(ctx,[[-2,-10.5],[0,-8.3],[1.5,-10.5]],'#fbe0bb',.55);
  line(ctx,[[-2.6,-4.6],[2.2,-4.1]],'#402217',1.2);
  oval(ctx,-1,-4.4,.85,.85,'#e4f5ff');
  polygon(ctx,[[3.4,-2.9],[5.9,-2.2],[6.2,-.6],[4.4,-.6]],'#dbe2dd');
  line(ctx,[[-2.8,0],[5.8,0]],'#2c2020',.65);ctx.restore();
}

export function bolo(ctx) {
  line(ctx,[[-3,-59],[0,-55],[3,-59]],'#342b27',1.1);
  for(const s of [-1,1]){
    line(ctx,[[0,-55],[s*1.2,-47+s]],'#352e29',.78);
    line(ctx,[[s,-48+s],[s*1.3,-45+s]],'#989ba3',1);
  }
  oval(ctx,0,-54.6,2.6,3,'#636d77');
  oval(ctx,0,-54.8,2.3,2.7,'#f8efdc');
  oval(ctx,0,-54.8,1.85,2.22,'#138e93');
  oval(ctx,.38,-55.2,1.25,1.52,'#4be4cf');
  oval(ctx,.8,-55.9,.5,.6,'#fffeff');
}

export function luxuryCase(ctx, x, y, initials, flip) {
  ctx.save();ctx.translate(x,y);
  rounded(ctx,-1,4,15,10.4,1.3,'#0d1014');
  for (let row=0;row<4;row++) for (let col=0;col<5;col++) {
    rounded(ctx,-.5+col*2.82,4.3+row*2.4,2.48,2,.65,row===0?'#383a3f':'#24282e');
  }
  line(ctx,[[-.5,7],[13.4,7]],'#c29243',.55);
  for(const u of [1,11]) rounded(ctx,u,6.3,1.4,1.8,.2,'#ffdd87');
  ctx.translate(6.5,12.6);
  if (flip) ctx.scale(-1,1);
  ctx.font='bold 5px Georgia';ctx.fillStyle='#ffde89';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillText(initials || '',0,0,9);ctx.restore();
}

export function sunsetDeck(ctx, facing) {
  const paint=ctx.createLinearGradient(-31*facing,0,31*facing,0);
  for(const [at,color] of [[0,'#6a33c9'],[.3,'#d2369e'],[.65,'#ff7149'],[1,'#ffdc63']])paint.addColorStop(at,color);
  ctx.shadowColor='#ff608e';ctx.shadowBlur=12;
  oval(ctx,0,0,32,6,'#ff89ba');
  oval(ctx,0,-2,32,6,'#271334');
  oval(ctx,0,-5,32,6,paint);
  oval(ctx,facing*21,-5,5,3.7,'#ffe199');
  for(const s of [-1,1]) rounded(ctx,s*7-5,-9,10,6,2,'#231940');
  line(ctx,[[-29,-3],[0,-1],[29,-3]],'#fff3aa',1);
}

// Trail segments use recent world positions so the glow follows turns.
export function boardWake(ctx, actor, t, aspect) {
  const wake=actor.wake || (actor.wake=[]);
  const broom=actor.look.broom;
  if (!actor.riding || !(actor.look.sunsetBoard || broom)) { wake.length=0;return; }
  while(wake.length && t-wake[0].t>.38) wake.shift();
  if (actor.walking && (!wake.length || t-wake.at(-1).t>.018)) wake.push({x:actor.x,y:actor.y,t});
  if(wake.length<2)return;
  ctx.save();ctx.shadowColor=broom?'#ac86ff':'#fc5d9b';ctx.shadowBlur=8;
  for (const [i,p] of wake.entries()) {
    const a=1-(t-p.t)/.38;
    const x=(p.x-p.y)*32*aspect, y=(p.x+p.y)*16;
    ctx.globalAlpha=a*.88;
    if (broom) {
      glint(ctx,x,y-16-14*a+6*Math.sin(p.t*92),1+3*a,i%2?'#ffe49c':'#c8b5ff');
      continue;
    }
    oval(ctx,x,y,15*a,3*a,i%2?'#ff8c4a':'#fd55cd');
    oval(ctx,x,y+5*a,1.6,1.6,'#ffe89e');
  }
  ctx.restore();
}
// The cut clips both the tie and the weave. Actor handles pose and back view.
export function silk(ctx,look){
  const bow=look.cut===2,w=look.cut===1?1.25:2.2;
  ctx.save();
  const edge=bow?[[-5,-59],[0,-57.6],[5,-59],[5,-54],[0,-56],[-5,-54]]:
    [[-1,-57],[1,-57],[w,-44],[0,-42],[-w,-44]];
  ctx.beginPath();for(const [x,y] of edge)ctx.lineTo(x,y);ctx.closePath();
  ctx.fillStyle=look.tie;ctx.fill();ctx.strokeStyle='#190c197f';ctx.lineWidth=.4;ctx.stroke();
  ctx.save();ctx.clip();ctx.fillStyle=ctx.strokeStyle='#fff5d8da';ctx.lineWidth=.64;
  for(let y=-60;y<-39;y+=3){
    if(look.fabric===1){ctx.beginPath();ctx.moveTo(-6,y+5);ctx.lineTo(6,y-2);ctx.stroke();}
    if(look.fabric===2)for(let x=-4;x<=4;x+=2){ctx.beginPath();ctx.arc(x,y,.5,0,Math.PI*2);ctx.fill();}
    if(look.fabric===3){ctx.fillRect(-6,y,12,.54);for(let x=-5;x<6;x+=3)ctx.fillRect(x,y,.45,3);}
  }
  ctx.restore();ctx.fillStyle=look.tie;ctx.fillRect(-1.3,-58,2.6,2.5);
  ctx.fillStyle='#1b051e66';ctx.fillRect(-1.3,-56,2.6,.65);ctx.restore();
}
