import { LIBRARY_FLAGS, WINDOW_FLAGS } from '../data/court-flags.js';

import { cachedArt } from './landscape.js';

const images=new Map();
function flagImage(code,assets){
  if(typeof Image==='undefined')return null;
  if(!images.has(code)){
    const img=new Image();
    img.decoding='async';
    img.src=assets?.['flags/'+code+'.png'] || 'assets/mars/flags/'+code+'.png';
    images.set(code,img);
  }
  const image=images.get(code);
  return image.complete && image.naturalWidth ? image : null;
}

// Both walls use the same hanging silk and turned brass stand. The hoists
// follow the isometric wall planes. Keep the flags themselves right-reading.
export function districtStandards(ctx,assets){
  for(const [side,flags,first,gap] of [[-1,LIBRARY_FLAGS,38,37],[1,WINDOW_FLAGS,43,39]]){
    for(const [i,code] of flags.entries()){
      const image=flagImage(code,assets);
      if(!image)continue;
      const distance=first+i*gap;
      cachedArt(ctx,'bar-standard-'+code,side*distance-26,32+distance/2-123,58,137,c=>{
        c.translate(26,123);
        drawStandard(c,image);
      });
    }
  }
}

function drawStandard(ctx,image){
  const brass=ctx.createLinearGradient(-13,0,13,0);
  ['#5e2b0c','#dda045','#fff3aa','#a36220','#4d2109'].forEach((c,j)=>brass.addColorStop(j/4,c));
  function ellipse(x,y,w,h,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
  }
  ellipse(2,2,19,7,'#240a0477');
  ellipse(0,0,14,6,'#431e08');
  ellipse(0,-2,13,5,brass);
  ellipse(0,-5,8,4,brass);
  ctx.fillStyle='#764217';ctx.fillRect(-2,-109,4,104);
  ctx.fillStyle='#ffcf75';ctx.fillRect(-1,-109,1.4,104);
  ellipse(0,-111,3.6,5,brass);

  // Narrow strips follow the gathered hoist, then flare at the hem.
  // Vary the fall of the cloth so the insignia bend with the folds.
  const edge=(u,v)=>{
    const pleat=Math.sin(u*5*Math.PI+.4);
    return [-3+u*11+v*(-12+21*u)+v*v*3+pleat*v*1.6,
      -106+v*(82+3.5*pleat+4*u)+u*3];
  };
  const outline=[];
  for(let i=0;i<=30;i++)outline.push(edge(i/30,0));
  for(let i=30;i>=0;i--)outline.push(edge(i/30,1));
  ctx.beginPath();for(const [x,y] of outline)ctx.lineTo(x,y);ctx.closePath();
  ctx.shadowColor='#1c0704c9';ctx.shadowOffsetX=3;ctx.shadowOffsetY=3;ctx.shadowBlur=4;
  ctx.fillStyle='#581e0b';ctx.fill();
  ctx.shadowColor='transparent';ctx.lineWidth=1.7;ctx.strokeStyle='#bc8031';ctx.stroke();ctx.clip();
  const width=image.naturalWidth,height=image.naturalHeight;
  for(let i=0;i<30;i++){
    const u=i/30;
    const [x,y]=edge(u,0),[a,b]=edge(u,1),[c,d]=edge((i+1)/30,1);
    ctx.save();
    ctx.transform(a-x,b-y,c-a,d-b,x,y);
    ctx.drawImage(image,0,(29-i)*height/30,width,height/30,0,1.35,1.04,-1.55);
    ctx.fillStyle='rgba(35,8,1,'+(.31+.23*Math.sin(u*5*Math.PI+1.7))+')';
    ctx.fillRect(0,-.15,1.04,1.45);
    ctx.restore();
  }
  const light=ctx.createLinearGradient(-12,-106,12,-22);
  for(const [p,c] of [[0,'#ffbb6166'],[.22,'#40120c38'],[.52,'#ffe7aa11'],[.9,'#250e0855'],[1,'#ddb57566']])light.addColorStop(p,c);
  ctx.fillStyle=light;ctx.fillRect(-20,-112,46,100);
}
