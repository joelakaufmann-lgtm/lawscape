// The front of each console is an elliptical arc. The raised lip, inset
// surface and fluting share its projection so the desks read at walking zoom.
import { line, oval, rounded, polygon } from '../entities/robots.js';
import { goldPlaque } from './signs.js';

function band(ctx,x,y,w,h,...colors){
  const fill=ctx.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
  return fill;
}

function counter(ctx,r,top,trim){
  const front=band(ctx,-r,0,2*r,0,'#291314','#84412e','#341513','#75361c','#190d0b');
  const brass=band(ctx,-r,0,2*r,0,'#753a19','#ffcc7c','#9f6122','#fdefb6','#8b481c');
  for(const [z,w,h,c] of [[0,r-3,23,brass],[-3,r-4,22,front],[-28,r-3,23,brass],[-31,r,24,'#120d19'],[-34,r,24,brass],[-36,r-1,23,top]]){
    if(z===-28){
      for(let j=0;j<40;j++){
        const theta=(j+.5)*Math.PI/40,x=(r-4)*Math.cos(theta),y=22*Math.sin(theta);
        line(ctx,[[x,y-5],[x,y-28]],'#1e0f0c',Math.sin(theta)*2+.6);
        line(ctx,[[x+1.4,y-5],[x+1.4,y-28]],'#ffd59070',.85);
      }
    }
    ctx.fillStyle=c;ctx.fillRect(-w,z-3,2*w,3);
    oval(ctx,0,z,w,h,c);
    if(z===-3)ctx.fillRect(-w,-28,2*w,25);
    if(z===-31){
      ctx.save();ctx.beginPath();ctx.ellipse(0,z,w,24,0,0,Math.PI);
      ctx.strokeStyle=trim;ctx.shadowColor=trim;ctx.shadowBlur=6;ctx.lineWidth=1.3;ctx.stroke();ctx.restore();
    }
  }
}

export function registryDesk(ctx,x,y){
  ctx.save();ctx.translate(x+32,y+16);
  const jade=band(ctx,-45,-60,80,40,'#012123','#286261','#0e3435','#236059','#082021');
  const metal=band(ctx,-12,-20,22,20,'#99501e','#ffe1a3','#b46728','#ffdf8e');
  counter(ctx,62,jade,'#ffde90');
  for(const [r,c] of [[16,metal],[14,'#0d3535'],[12,metal],[11,'#17423c']])oval(ctx,0,6,r,r,c);
  ctx.textAlign='center';ctx.font='bold 15px Georgia, serif';ctx.fillStyle='#ffdf94';ctx.fillText('⚖',0,11);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)line(ctx,[[side*19,2+i*4],[side*(50-i*6),-5+i*5]],'#efbc75',1);
  }
  // An open ledger, signature line, stylus and brass seal.
  ctx.save();ctx.transform(1,.13,-.21,.55,0,-37);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    rounded(ctx,0,-13,21,27,2,'#782e19');
    rounded(ctx,0,-14,19,25,1,'#ffe3b0');
    for(let i=0;i<5;i++)line(ctx,[[3,-10+i*4],[16,-10+i*4]],'#925532',.75);
    ctx.restore();
  }
  oval(ctx,13,6,3,3,'#952721');line(ctx,[[22,-9],[25,10]],'#ebc973',2);
  ctx.restore();
  // The brass lamp casts a pool of green light on the stone.
  ctx.save();ctx.translate(-39,-35);
  oval(ctx,0,0,10,4,metal);line(ctx,[[0,0],[0,-25]],'#f7c379',2.5);
  rounded(ctx,-14,-30,28,12,5,'#bb8938');
  rounded(ctx,-12,-29,24,10,4,band(ctx,0,-29,0,10,'#70ffa7','#00613b','#048b4a'));
  ctx.shadowBlur=10;ctx.shadowColor='#8affa0';oval(ctx,0,-19,13,2.1,'#f5ffd2');
  ctx.restore();
  ctx.transform(1,.24,0,1,40,-37);
  rounded(ctx,-11,-2,22,4,1,metal);rounded(ctx,-2,-15,4,15,1,'#b17b36');
  rounded(ctx,-14,-24,28,19,2,metal);rounded(ctx,-13,-23,26,17,2,'#0c2d33');
  ctx.fillStyle='#a1ffe0';ctx.font='bold 6px Arial';ctx.fillText('BAR',0,-15);
  for(const u of [-8,-4,0,4,8])oval(ctx,u,-10,.9,.9,'#ffc067');
  ctx.restore();
}

export function visitorLedger(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  const wood=band(ctx,-19,0,38,0,'#38150d','#ae5b2a','#662712','#3d150b','#8f4521','#2b100b');
  const brass=band(ctx,-19,0,38,0,'#7f420f','#ffe1a3','#ae612b','#ffea9f','#854310');
  oval(ctx,3,1,30,10,'#2d0f0955');
  for(const [v,w,c] of [[1,24,wood],[-2,24,brass],[-4,22,wood],[-8,18,brass]])oval(ctx,0,v,w,7,c);
  rounded(ctx,-15,-37,30,30,3,wood);
  for(let j=-12;j<=12;j+=4)line(ctx,[[j,-30],[j,-8]],'#ffcd718c',1);
  oval(ctx,0,-9,16,3,brass);
  rounded(ctx,-45,-44,90,26,3,'#30100b');
  rounded(ctx,-44,-42,88,22,2,'#88411e');
  goldPlaque(ctx,0,-30,85,18,'Visitor Ledger',11.5);
  // Sloping writing surface and a bound ledger with raised, gilt-edged leaves.
  polygon(ctx,[[-45,-41],[-36,-70],[36,-70],[45,-41]],'#c58133');
  polygon(ctx,[[-43,-43],[-35,-69],[35,-69],[43,-43]],'#341510');
  ctx.save();ctx.translate(-4,0);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    polygon(ctx,[[0,-41],[35,-44],[30,-71],[0,-69]],'#0b3836');
    polygon(ctx,[[0,-43],[32,-46],[28,-71],[0,-69]],'#d39242');
    for(const offset of [2,0]){
      ctx.beginPath();ctx.moveTo(0,-68+offset);ctx.quadraticCurveTo(10,-76+offset,27,-72+offset);
      ctx.lineTo(32,-48+offset);ctx.quadraticCurveTo(13,-52+offset,0,-45+offset);ctx.closePath();
      ctx.fillStyle=offset?'#f2cb8f':band(ctx,0,0,31,0,'#af7344','#ffefc6','#fffae7','#f6d8a2');ctx.fill();
    }
    for(let i=0;i<5;i++){
      const v=-66+i*4;
      line(ctx,[[3,v],[10,v-2],[20,v-2.4],[25+i,v-2]],'#ad7549',.6);
    }
    for(let i=0;i<(side<0?4:2);i++){
      const v=-66+i*4;
      line(ctx,[[6,v-1],[10,v-4],[9,v-1],[14,v-4],[13,v-2],[19+i,v-3]],'#433e40',.9);
    }
    ctx.restore();
  }
  polygon(ctx,[[4,-49],[8,-50],[9,-37],[6,-39],[4,-36]],'#a12321');
  ctx.restore();
  // Brass quill and inkwell.
  oval(ctx,34,-52,6,3,brass);rounded(ctx,29,-59,10,7,2,'#132432');oval(ctx,34,-59,5,2,'#e3b25d');
  polygon(ctx,[[37,-65],[37,-77],[41,-84],[49,-92],[53,-93],[51,-82],[46,-77],[50,-78],[46,-72]],brass);
  line(ctx,[[34,-59],[42,-77],[52,-92]],'#fff3b4',1.3);
  ctx.restore();
}
