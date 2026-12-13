import { FLAG_CODES, FOUNDING_FLAGS } from '../data/court-flags.js';

const images=new Map();
function flagImage(code,assets){
  if(!FLAG_CODES.has(code)||typeof Image==='undefined')return null;
  if(!images.has(code)){
    const img=new Image();
    img.decoding='async';
    img.src=assets?.['flags/'+code+'.png'] || 'assets/mars/flags/'+code+'.png';
    images.set(code,img);
  }
  const image=images.get(code);
  return image.complete && image.naturalWidth ? image : null;
}

// Keep the three national standards in place. Cycle larger collections
// through the adjacent frames, without taking floor space from the gallery.
function displayedFlags(flags,t){
  const extra=flags.slice(3);
  const page=Math.floor(t/10)%Math.max(1,Math.ceil(extra.length/3));
  return [...FOUNDING_FLAGS,...extra.slice(page*3,page*3+3)];
}

export function courtFlags(ctx,flags=FOUNDING_FLAGS,t=0,assets){
  const visible=displayedFlags(flags,t);
  // Reserve the same wall space on a short last page. Six standards
  // fit below the clock at normal zoom without covering the cornice.
  const step=94, slots=Math.min(6,Math.max(3,flags.length));
  const scale=Math.min(1,4.6/slots), half=step*scale*slots/2;
  ctx.save();
  ctx.transform(scale,-.5*scale,0,scale,-374-half,-42.5+half*.5+(1-scale)*25);
  for(const code of visible){
    const img=flagImage(code,assets);
    if(img){
      const w=80,h=49;
      ctx.fillStyle='#29160c';ctx.fillRect(-4,-4,w+8,h+8);
      ctx.strokeStyle='#eec587';ctx.lineWidth=2.2;ctx.strokeRect(-2,-2,w+4,h+4);
      ctx.drawImage(img,0,0,w,h);
      const light=ctx.createLinearGradient(0,0,w,0);
      for(const [x,c] of [[0,'#2b0c0450'],[.22,'#fffaee14'],[.46,'#35110138'],[.72,'#fff7d622'],[1,'#32170044']])light.addColorStop(x,c);
      ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    }
    ctx.translate(step,0);
  }
  ctx.restore();
}

// The District Court painting already includes a US standard at (833,366)
// on its 1040px guide. Continue that row along the wall beside the judge.
export function districtStandards(ctx,flags=FOUNDING_FLAGS,t=0,assets){
  const positions=[-1,-2,1,-3,2];
  for(const [i,code] of displayedFlags(flags,t).slice(1).entries()){
    const image=flagImage(code,assets);
    if(!image)continue;
    const offset=positions[i]*43;
    ctx.save();ctx.translate(607+offset,337+offset/2);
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

    // Pleated, vertically hung fabric with a gilt hem.
    ctx.beginPath();ctx.moveTo(-6,-104);ctx.lineTo(13,-104);
    ctx.bezierCurveTo(16,-80,10,-55,15,-32);
    ctx.quadraticCurveTo(10,-27,6,-31);
    ctx.quadraticCurveTo(2,-34,-1,-30);
    ctx.lineTo(-10,-34);ctx.bezierCurveTo(-6,-57,-10,-76,-6,-104);
    ctx.closePath();ctx.lineWidth=2;ctx.strokeStyle='#c2904e';ctx.stroke();ctx.clip();
    ctx.save();ctx.translate(15,-104);ctx.rotate(Math.PI/2);
    ctx.drawImage(image,0,0,76,25);ctx.restore();
    const silk=ctx.createLinearGradient(-10,0,15,0);
    for(const [p,c] of [[0,'#210a0499'],[.18,'#ffd99933'],[.34,'#22080380'],[.59,'#fff8e122'],[.74,'#2a100d88'],[1,'#ffddaa33']])silk.addColorStop(p,c);
    ctx.fillStyle=silk;ctx.fillRect(-10,-104,26,77);
    ctx.restore();
  }
}
