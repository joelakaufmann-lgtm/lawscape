import { Actor } from '../entities/actor.js';
import { conferenceLine } from '../data/legalquants.js';

// Render the actual human silhouettes once into transparent phosphor
// plates. Keep all six physical conference chairs available to visitors.
const silhouettes=[];
function silhouette(prop){
  if(silhouettes[prop.index])return silhouettes[prop.index];
  const sheet=document.createElement('canvas');
  sheet.width=120;sheet.height=220;
  const c=sheet.getContext('2d');c.scale(2,2);
  const visitor=new Actor(0,0,{suit:'#268769',shirt:'#b5ffe4',tie:'#176551',skin:1,hair:1,hairStyle:prop.style,gender:prop.index===1?'female':'male'});
  visitor.facing=prop.facing;
  visitor.draw(c,30,100,0);
  c.globalCompositeOperation='source-atop';
  c.fillStyle='#00f99989';c.fillRect(0,0,60,100);
  for(let y=8;y<101;y+=2){c.fillStyle='#caffef96';c.fillRect(0,y,60,.45);}
  silhouettes[prop.index]=sheet;
  return sheet;
}
export function projectionGuest(ctx,x,y,prop,t){
  const fixed=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const time=fixed?0:t, speaking=conferenceLine(time).index===prop.index;
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#123c35';ctx.strokeStyle='#73ffba';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.ellipse(0,0,19,8,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  const beam=ctx.createLinearGradient(0,0,0,-110);
  beam.addColorStop(0,'#41ffe56e');beam.addColorStop(1,'#00ff8510');
  ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(-24,-103);
  ctx.lineTo(24,-103);ctx.lineTo(14,0);ctx.fill();
  ctx.globalAlpha=speaking ? .96 : .76;
  ctx.shadowBlur=speaking?13:6;ctx.shadowColor='#5dffaf';
  if(typeof document!=='undefined')ctx.drawImage(silhouette(prop),-33,-115+Math.sin(time*1.5+prop.index)*1.4,66,121);
  ctx.restore();
}
