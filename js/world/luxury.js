// Depot catalogue studies and the delivered objects use the same canvas art.
import { texture } from '../engine/habitat.js';
import { cachedArt, seeded } from './landscape.js';
import { line, polygon, oval, rounded } from '../entities/robots.js';

export function neon(ctx, t, welcome) {
  ctx.save();
  const power = welcome ? .88+.12*Math.cos(t*11) : .64+.04*Math.cos(t*2);
  ctx.shadowColor='#fd172a';ctx.shadowBlur=welcome?24:9;
  rounded(ctx,-54,-14,108,28,6,'#260c18e6');
  ctx.globalAlpha=power;
  ctx.strokeStyle='#ff3549';ctx.lineWidth=1.2;ctx.stroke();
  ctx.font='italic bold 15px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ff213a';ctx.fillText('OBJECTION!',0,1,100);
  ctx.shadowBlur=5;ctx.fillStyle='#ffdad4';ctx.fillText('OBJECTION!',0,1,100);
  ctx.restore();
}

export function diploma(ctx, name) {
  ctx.save();
  const gold=ctx.createLinearGradient(-40,-24,38,20);
  ['#9b5a17','#ffe69d','#9d631c','#ffd473','#7d4918'].forEach((c,i)=>gold.addColorStop(i/4,c));
  for(const [d,color] of [[0,'#422615'],[1,gold],[4,'#432613'],[5,gold],[6,'#fff1cc']]){
    ctx.fillStyle=color;ctx.fillRect(-44+d,-31+d,88-2*d,62-2*d);
  }
  ctx.strokeStyle='#bc8c39';ctx.lineWidth=.5;ctx.strokeRect(-36,-23,72,46);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#4f2916';
  ctx.font='bold 6px Georgia';ctx.fillText('University of Mars',0,-16);
  ctx.font='4px Georgia';ctx.fillText('S C H O O L   O F   L A W',0,-9);
  ctx.font='italic bold 7px Georgia';ctx.fillText(name,0,1,66);
  ctx.font='italic 4px Georgia';ctx.fillText('Juris Doctor',0,9);
  line(ctx,[[-28,17],[-9,17]],'#876329',.5);line(ctx,[[9,17],[28,17]],'#876329',.5);
  oval(ctx,0,16,5,5,gold);oval(ctx,0,16,3.2,3.2,'#982f24');
  ctx.fillStyle='#ffda75';ctx.fillText('M',0,16.5);ctx.restore();
}

export function aquarium(ctx, t, fish) {
  ctx.save();
  const sea=ctx.createLinearGradient(0,-29,0,30);
  sea.addColorStop(0,'#36e2df');sea.addColorStop(.17,'#137897');sea.addColorStop(1,'#091831');
  rounded(ctx,-50,-30,100,61,5,'#302c39');
  rounded(ctx,-48,-27,96,55,3,sea);
  ctx.save();ctx.clip();
  for(let i=-2;i<=2;i++){
    const x=i*24+Math.cos(t+i)*4;
    polygon(ctx,[[x,-27],[x+10,-27],[x-16,27],[x-24,27]],'#ccfffe12');
  }
  for(let i=0;i<26;i++) {
    const x=(i*41)%96-48;
    const y=26-((i*13+t*8)%52);
    oval(ctx,x+Math.cos(t+i),y,.48+i%3*.35,.48+i%3*.35,'#c4ffff88');
    if(Math.abs(x)>22)line(ctx,[[x,29],[x+Math.sin(i)*2,23],[x+Math.cos(t+i)*3,12+i%10]],i%2?'#07ccac':'#1b7f86',1.5);
  }
  for(const [i,kind] of ['mud','glass','jaw'].entries()) {
    if(!fish.includes(kind))continue;
    ctx.save();
    const a=t*(.59-i*.07)+i*2.1;
    ctx.translate(33*Math.sin(a),-16+15*i+Math.sin(a*2)*2);
    ctx.scale(Math.cos(a)<0?-1:1,1);
    const color=['#ffba53','#9fffff','#fc7890'][i];
    ctx.shadowColor=color;ctx.shadowBlur=5;
    polygon(ctx,[[-4,0],[-11,-4],[-10+Math.sin(t*6),4]],color);
    oval(ctx,0,0,7+i,3.6,color);
    if (kind==='jaw') rounded(ctx,3,1,7,2.8,1,'#ffe1bc');
    if (kind==='glass') oval(ctx,0,0,2.3,2.3,'#fff');
    for(const dx of kind==='mud'?[-2,1,4]:[4]) oval(ctx,dx,-1.6,1,1,'#102938');
    ctx.restore();
  }
  ctx.restore();
  for (const v of [-29,29]) line(ctx,[[-47,v],[47,v]],'#d5ab6a',1.5);
  ctx.restore();
}

// The sandstone horizon and the beach are a single continuous view across
// both open sides. Cache the static ripples separately from the sun glints.
function shoreline(ctx,t,height,poolRoom){
  const horizon=texture('horizon');
  const top=16-height;
  ctx.save();
  ctx.beginPath();ctx.moveTo(-256,144);ctx.lineTo(-256,top+128);ctx.lineTo(0,top);
  ctx.lineTo(288,top+144);ctx.lineTo(288,161);ctx.lineTo(0,16);ctx.closePath();ctx.clip();
  const sky=ctx.createLinearGradient(0,top,0,0);
  for(const [p,c] of [[0,'#101d35'],[.52,'#873c39'],[.82,'#ffa14a'],[1,'#a95b40']])sky.addColorStop(p,c);
  ctx.fillStyle=sky;ctx.fillRect(-260,top,560,height);
  if(horizon){
    const split=Math.round(horizon.height*.08);
    function drawRange(){
      ctx.drawImage(horizon,0,0,horizon.width,split,-220,top,780,-130-top);
      ctx.drawImage(horizon,0,split,horizon.width,horizon.height-split,-220,-131,780,294);
    }
    drawRange();
    // Reflect just the outer edge hidden behind the left drape.
    ctx.save();ctx.translate(-440,0);ctx.scale(-1,1);drawRange();ctx.restore();
    const night=ctx.createLinearGradient(0,top,0,-94);
    night.addColorStop(0,'#101d35');night.addColorStop(1,'#11162c00');
    ctx.fillStyle=night;ctx.fillRect(-256,top,544,-94-top);
  }else oval(ctx,-169,-92,16,16,'#fff0bf');
  for(let i=0;i<50;i++)oval(ctx,Math.sin(i*37.1)*230,top+Math.cos(i*43.2)*82+24,i%3?.45:.85,.65,'#fff4d6ae');
  cachedArt(ctx,'redacre-shore',-256,-8,544,172,c=>{
    const rand=seeded(42);
    const color=c.createLinearGradient(0,0,0,165);
    for(const [p,s] of [[0,'#ffbc87'],[.05,'#9e8a7e'],[.17,'#506f7e'],[.55,'#086873'],[.85,'#239695'],[1,'#ffe5ae']])color.addColorStop(p,s);
    c.fillStyle=color;c.fillRect(0,0,544,172);
    const path=c.createRadialGradient(87,12,1,87,12,102);
    path.addColorStop(0,'#fff8cbdf');path.addColorStop(.4,'#ffbf7382');path.addColorStop(1,'#ff8d3700');
    c.fillStyle=path;c.fillRect(0,0,180,130);
    for(let i=0;i<4900;i++){
      const x=rand()*544,y=rand()**1.4*160,w=rand()*(5+y*.12);
      c.fillStyle=i%3?'#99e6f443':'#15254329';
      c.fillRect(x,y,w,.3+y*.005);
    }
    // A sliver of the artificial beach along the east shore.
    for(let i=0;i<544;i++){
      const bank=104+Math.sin(i*.033)*8+Math.sin(i*.12)*2;
      c.fillStyle='#e9be86';c.fillRect(i,bank,1.2,77);
      c.fillStyle='#fff2c1';c.fillRect(i,bank-2+rand()*2,1.2,4);
      c.fillStyle='#e0fff9ad';c.fillRect(i,bank-8+Math.cos(i*.07)*2,1.2,1+rand());
    }
  });
  if(poolRoom){
    // Through the tinted pool-house glazing the cliffs fall into blue shade.
    const dusk=ctx.createLinearGradient(0,top,0,120);
    dusk.addColorStop(0,'#001034d9');dusk.addColorStop(.58,'#3d2b6269');
    dusk.addColorStop(1,'#06315e92');
    ctx.fillStyle=dusk;ctx.fillRect(-256,top,544,162-top);
    for(let i=0;i<38;i++){
      const x=164+27*Math.sin(9*i)+61*Math.cos(i*28),y=-13+3*Math.sin(i*12);
      oval(ctx,x,y,1.3,.85,i%2?'#ffd684':'#fff3cc');
    }
  }
  for(let j=0;j<95;j++){
    const y=(j*17)%91,x=-169+Math.sin(j*4.6)*(6+y*.39);
    ctx.globalAlpha=.43+.35*Math.cos(j+t*1.6);
    line(ctx,[[x,y-7],[x+4+2*Math.sin(t+j),y-7]],'#fff5c7',1);
  }
  ctx.restore();
}

// Carved timber, tied linen and a low glass balustrade frame the sea.
function veranda(ctx,w,h,poolRoom){
  const wood=ctx.createLinearGradient(0,-h,0,-h+18);
  for(const [d,c] of [[0,'#352114'],[.16,'#cf9e6e'],[.33,'#694021'],[.77,'#2a1511'],[1,'#e3a65c']])wood.addColorStop(d,c);
  ctx.fillStyle=wood;ctx.fillRect(0,-h,w,18);
  ctx.fillStyle='#35251f';ctx.fillRect(0,-4,w,6);
  ctx.fillStyle='#164c5b5b';ctx.fillRect(0,-37,w,33);
  for(let i=0;i<=w;i+=32){
    line(ctx,[[i,-36],[i,-4]],'#ffedbc9c',.9);
    polygon(ctx,[[i+14,-36],[i+23,-36],[i+9,-4],[i,-4]],'#b6edee21');
  }
  line(ctx,[[0,-37],[w,-37]],'#4b2318',4);line(ctx,[[0,-38],[w,-38]],'#fbd597',2);
  for(const side of [-1,1]){
    ctx.save();
    if(side<0){ctx.translate(w,0);ctx.scale(-1,1);}
    const pillar=ctx.createLinearGradient(0,0,14,0);
    for(const [d,c] of [[0,'#28120c'],[.2,'#9d501f'],[.5,'#643517'],[.8,'#deb17c'],[1,'#291610']])pillar.addColorStop(d,c);
    ctx.fillStyle=pillar;ctx.fillRect(0,-h,14,h);
    for(const y of [-h+14,-h+21,-20,-15,-5]){
      ctx.fillStyle='#e9b457';ctx.fillRect(-1,y,17,2);
    }
    if(poolRoom){ctx.restore();continue;}
    const silk=ctx.createLinearGradient(7,0,54,0);
    for(let i=0;i<=10;i++)silk.addColorStop(i/10,i%2?'#eed7aec7':'#fffdeede');
    ctx.beginPath();ctx.moveTo(10,-h+18);ctx.lineTo(68,-h+18);
    ctx.quadraticCurveTo(60,-h*.6,25,-h*.4);
    ctx.quadraticCurveTo(31,-39,49,-10);
    ctx.lineTo(12,-6);ctx.closePath();ctx.fillStyle=silk;ctx.fill();
    for(let i=0;i<6;i++){
      ctx.beginPath();ctx.moveTo(18+i*9,-h+18);ctx.quadraticCurveTo(24+i*7,-h*.6,13+i*2,-h*.4);
      ctx.quadraticCurveTo(13+i*4,-33,15+i*6,-10);ctx.strokeStyle='#a579486b';ctx.lineWidth=.9;ctx.stroke();
    }
    line(ctx,[[11,-h*.4],[25,-h*.4-3]],'#97652a',5);
    line(ctx,[[11,-h*.4-1],[25,-h*.4-4]],'#ffe092',2);
    ctx.restore();
  }
  if(poolRoom){
    // Timber louvres above the deck and pendants reflected in the pool.
    for(let x=15;x<w-15;x+=10){
      polygon(ctx,[[x,-h+16],[x+7,-h+16],[x+3,-h+27],[x-4,-h+27]],'#633322');
      line(ctx,[[x-4,-h+27],[x+3,-h+27]],'#ffc06c',1.2);
    }
    for(let i=0;i<5;i++){
      const x=(i+.5)*w/5,y=-h+56-(i%2)*16;
      line(ctx,[[x,-h+20],[x,y]],'#372216',1.1);
      const glow=ctx.createRadialGradient(x,y,0,x,y,40);
      glow.addColorStop(0,'#ffc96497');glow.addColorStop(1,'#ff974100');
      oval(ctx,x,y,40,40,glow);
      oval(ctx,x,y,8,10,'#fbc965');
      oval(ctx,x,y,5,9,'#fff7d3');
      for(const n of [4,8]){
        ctx.beginPath();ctx.ellipse(x,y,n,10,0,0,Math.PI*2);
        ctx.strokeStyle='#8e4b20';ctx.lineWidth=.7;ctx.stroke();
      }
      for(const dy of [-11,9])rounded(ctx,x-4,y+dy,8,2,1,'#78431d');
    }
    return;
  }
  // The bulbs hang from one catenary cable.
  ctx.save();
  const cableY=j=>-h+18+35*(Math.cosh(.95)-Math.cosh(.95*(1-j/6)));
  for(let j=0;j<=12;j++){
    const x=22+(w-44)*j/12;
    const y=cableY(j);
    if(j)line(ctx,[[x-(w-44)/12,cableY(j-1)],[x,y]],'#331c16',1.2);
    rounded(ctx,x-2,y,4,5,.6,'#52331b');
    ctx.shadowColor='#ffac4c';ctx.shadowBlur=9;oval(ctx,x,y+7,2.3,3.2,'#fffbc7');ctx.shadowBlur=0;
  }
  ctx.restore();
}

// Measure from the first walkable tile. The same bounds determine when a
// swimmer disappears beneath the surface, including diagonal approaches.
const basin={x:4,y:2,w:5,h:4};
function pool(ctx,t){
  const {x,y,w,h}=basin,W=w*32,H=h*32;
  ctx.save();ctx.transform(1,.5,-1,.5,0,16);ctx.translate((x-1)*32,(y-1)*32);
  cachedArt(ctx,'redacre-pool',-17,-17,W+34,H+34,c=>{
    c.translate(17,17);
    // Inlaid travertine coping, drainage slot and two ranks of blue mosaic.
    for(const [d,color] of [[15,'#271f1754'],[13,'#754525'],[12,'#fff3d7'],[10,'#cb9762'],
      [9,'#502e23'],[8,'#f6dab0'],[5,'#d0fffc'],[4,'#022f49'],[1,'#98fcff']]){
      rounded(c,-d,-d,W+d*2,H+d*2,d+5,color);
    }
    for(const flip of [false,true]){
      c.save();if(flip)c.transform(-1,0,0,-1,W,H);
      for(let i=0;i<W;i+=4)line(c,[[i,-3],[i,-2]],i%12?'#50c8d7':'#fbeabc',2);
      for(let i=0;i<H;i+=4)line(c,[[-3,i],[-2,i]],i%12?'#50c8d7':'#fbeabc',2);
      for(let i=0;i<W;i+=16)line(c,[[i,-8],[i,-5]],'#ad7950',.5);
      for(let i=0;i<H;i+=16)line(c,[[-8,i],[-5,i]],'#ad7950',.5);
      c.restore();
    }
    const water=c.createRadialGradient(20,120,4,85,88,114);
    for(const [d,color] of [[0,'#52ffff'],[.25,'#18dddb'],[.6,'#0386aa'],[.85,'#034569'],[1,'#06233e']])
      water.addColorStop(d,color);
    rounded(c,0,0,W,H,5,water);c.clip();
    for(let u=0;u<W;u+=5)line(c,[[u,0],[u,H]],'#d8ffff38',.5);
    for(let v=0;v<H;v+=5)line(c,[[0,v],[W,v]],'#d8ffff38',.5);
    for(let j=0;j<4;j++){
      rounded(c,-20,H-48+j*11,70-j*12,72,14,'#9efffc60');
      c.lineWidth=1;c.strokeStyle='#bcfffa';c.stroke();
    }
    const random=seeded(3874);
    for(let i=0;i<220;i++){
      const u=random()*W,v=random()*H;
      c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+3,v-3,u+7,v-2);
      c.quadraticCurveTo(u+6,v+1,u+10,v+3);c.strokeStyle='#c8fff836';
      c.stroke();
    }
    for(const u of [9,W-9])for(let v=9;v<H;v+=36){
      const light=c.createRadialGradient(u,v,.8,u,v,20);
      light.addColorStop(0,'#fff');light.addColorStop(.15,'#acffffdf');light.addColorStop(1,'#77fff000');
      oval(c,u,v,20,20,light);
    }
    // Warm, stretched reflections of the pendant lights in the far end.
    for(let u=32;u<W;u+=42)for(let i=0;i<17;i++){
      const a=random()*5,v=i*1.6;
      line(c,[[u-a+v*.5,v],[u+v*.5+3,v]],'#ffeabe59',1);
    }
  });
  ctx.beginPath();ctx.roundRect(0,0,W,H,5);ctx.clip();
  for(let i=0;i<115;i++){
    const u=i*53%W+3*Math.cos(t+i),v=i*17%H;
    line(ctx,[[u,v],[u+4,v-2],[u+9,v+Math.sin(i+t)]],'#ccffff70',.9);
  }
  ctx.restore();
}

function villaRug(ctx){
  ctx.save();ctx.transform(1,.5,-1,.5,0,16);ctx.translate(196,121);
  cachedArt(ctx,'villa-rug',-57,-57,114,114,c=>{
    c.translate(57,57);
    const rand=seeded(5340);
    for(let i=0;i<180;i++){
      c.rotate(Math.PI/90);line(c,[[50,0],[54+rand()*2,.6]],'#e0c38b',1.6);
    }
    for(const [r,color] of [[51,'#664629'],[50,'#e9d09c'],[48,'#236372'],[42,'#c79652'],[41,'#edd4a5'],[38,'#164052'],[37,'#225767']]){
      oval(c,0,0,r,r,color);
    }
    for(let i=0;i<48;i++){
      c.rotate(Math.PI/24);polygon(c,[[42.5,0],[45,-2.5],[47.5,0],[45,2.5]],'#ffe7ad');
      if(i%3===0){
        const h=i%6?21:33;
        polygon(c,[[0,0],[-4,8],[0,h],[4,8]],'#af8044');
        polygon(c,[[0,0],[0,h],[4,8]],'#ffebab');
      }
    }
    for(const [r,color] of [[9,'#edc27b'],[7.5,'#1f5563'],[4,'#d09e59']])oval(c,0,0,r,r,color);
    c.lineWidth=.5;c.strokeStyle='#fff4db2c';
    for(let r=1;r<=50;r++){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
  });
  ctx.restore();
}

// The suite and its pool pavilion share one continuous view over the water.
export function terrace(ctx,t,height,zone){
  const poolRoom=zone.poolRoom;
  shoreline(ctx,t,height,poolRoom);
  for(const s of [-1,1]){
    const width=s<0?256:288;
    ctx.save();ctx.transform(s,.5,0,1,0,16);
    veranda(ctx,width,height,poolRoom);ctx.restore();
  }
  if(poolRoom)pool(ctx,t);
  else villaRug(ctx);
}

export function poolDepth(zone, actor) {
  if (!zone.poolRoom) return 0;
  const {x,y,w,h}=basin;
  const u=actor.x-x+.5,v=actor.y-y+.5;
  return Math.min(1, Math.max(0, Math.min(u,w-u,v,h-v)*2));
}

// Cushions run down the length of the teak base. A second projection tilts
// the backrest around its hinge without changing the chair's footprint.
export function poolLounger(ctx,x,y,prop){
  const coral=prop.y===5||prop.x===8;
  cachedArt(ctx,'pool-lounger-'+coral,x-34,y-62,104,98,c=>{
    c.translate(34,62);
    const fabric=coral?'#b94d34':'#006475',light=coral?'#fe9e72':'#51ced4';
    for(const u of [-7,38])for(const v of [-10,10]){
      const a=u-v,b=(u+v)/2;
      line(c,[[a,b],[a,b-9]],'#683217',3.4);
      line(c,[[a-1,b],[a-1,b-9]],'#c4915c',.8);
      oval(c,a,b-1,1.8,1,'#cc9441');
    }
    polygon(c,[[-26,-5],[20,-28],[57,10],[57,16],[30,29],[-26,1]],'#693821');
    line(c,[[-25,-3],[30,24],[57,11]],'#c88444',1.7);
    for(const v of [-12,12]){
      line(c,[[2-v,-7+v/2],[-10-v,-32+v/2]],'#553223',3);
      line(c,[[2-v,-7+v/2],[-10-v,-32+v/2]],'#c79557',1);
    }
    c.save();c.transform(1,.5,-1,.5,0,-10);
    rounded(c,-14,-13,58,26,2,'#b97843');
    for(let u=-12;u<44;u+=3)line(c,[[u,-12],[u,12]],'#643519',.55);
    for(let i=0;i<6;i++)rounded(c,5-i,-12-i,37,24,3,i<2?'#ab6b38':'#dca45e');
    const linen=c.createLinearGradient(0,-17,0,7);
    for(const [d,s] of [[0,'#b87932'],[.2,'#efd9ab'],[.8,'#fff9dc'],[1,'#f2c096']])linen.addColorStop(d,s);
    rounded(c,0,-17,37,24,3,linen);
    for(const u of [6,14,22,30])line(c,[[u,-16],[u,6]],'#d9ad7a',.6);
    // Folded towel with contrasting border and twisted fringe.
    const towel=c.createLinearGradient(20,0,32,0);
    towel.addColorStop(0,light);towel.addColorStop(.35,fabric);towel.addColorStop(1,light);
    rounded(c,20,-17,12,25,1,towel);
    for(const v of [-16,-14,4,6])line(c,[[20,v],[32,v]],'#fff4cd',.9);
    c.restore();
    c.save();c.transform(1,.5,0,1,8,1);
    rounded(c,0,0,12,10,.5,fabric);
    for(let i=0;i<12;i+=2)line(c,[[i,8],[i,11]],light,.7);
    for(const v of [5,7])line(c,[[0,v],[12,v]],'#fad88c',.65);
    c.restore();
    c.save();c.transform(1,1.65,-1,.5,5,-13);
    rounded(c,-16,-12,17,24,1.4,'#9d6738');
    rounded(c,-17,-12,16,24,1.8,linen);
    for(const v of [-10,-9,9,10])line(c,[[-16,v],[-1,v]],light,.6);
    for(const u of [-10,-7,-4])line(c,[[u,-9],[u,9]],'#ccc194',.6);
    const cloth=c.createLinearGradient(-16,0,-10,0);
    cloth.addColorStop(0,light);cloth.addColorStop(.46,fabric);cloth.addColorStop(1,'#442e25');
    rounded(c,-16,-10,5,20,2,cloth);
    for(const v of [-8,8])line(c,[[-16,v],[-11,v]],'#faedbf',.6);
    c.restore();
    for(const v of [-12,12]){
      const u=-v;
      line(c,[[u+7,v/2-8],[u+7,v/2-18],[u+20,v/2-11],[u+20,v/2-2]],'#78431f',2.3);
      line(c,[[u+7,v/2-19],[u+20,v/2-12]],'#ffc481',1.4);
      oval(c,u+7,v/2-8,1.4,1.5,'#f5b565');
    }
  });
}

export function villaCabana(ctx,x,y){
  cachedArt(ctx,'villa-cabana',x-78,y-131,156,187,c=>{
    c.translate(78,131);
    const rhombus=(r,v)=>[[0,v-r*.5],[r,v],[0,v+r*.5],[-r,v]];
    const wood=c.createLinearGradient(-52,0,52,0);
    wood.addColorStop(0,'#714220');wood.addColorStop(.54,'#b96f31');wood.addColorStop(1,'#502714');
    for(const [v,r,color] of [[17,56,'#371707'],[14,56,wood],[6,56,'#ffc073'],[5,54,'#9d7042'],[0,53,'#f4d1a3'],[-5,52,'#fff3d5']])
      polygon(c,rhombus(r,v),color);
    const linen=c.createLinearGradient(0,-30,0,17);
    linen.addColorStop(0,'#d7b280');linen.addColorStop(.6,'#fff9da');linen.addColorStop(1,'#e0b77c');
    polygon(c,rhombus(52,-5),linen);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      polygon(c,[[0,-31],[48,-7],[48,-30],[0,-54]],'#b6a381');
      line(c,[[0,-54],[48,-30]],'#fff3d6',2);
      line(c,[[0,20],[45,-3]],'#986441',1);
      for(let i=0;i<3;i++){
        c.save();c.translate(7+i*12,-32+i*6);c.rotate(.25);
        const pillow=c.createRadialGradient(-2,-2,1,1,1,12);
        pillow.addColorStop(0,i%2?'#ffbc85':'#51c5b1');
        pillow.addColorStop(.65,i%2?'#b63a22':'#057583');pillow.addColorStop(1,'#382813');
        oval(c,2,9,10,4,'#5e402478');
        rounded(c,-8,-7,16,15,4,pillow);
        c.strokeStyle='#f0d8ab';c.lineWidth=.8;c.stroke();
        oval(c,-1,-1,1,1,'#ffe2b3');
        line(c,[[-5,-5],[-1,-1],[5,-4]],'#ffefd896',.6);
        c.restore();
      }
      c.restore();
    }
    // Velvet throw over the front of the daybed.
    polygon(c,[[-22,10],[0,-1],[24,10],[0,21]],'#21777b');
    for(let i=0;i<3;i++)line(c,[[-21+i*3,9-i],[0,19-i],[21-i*3,9-i]],i%2?'#fff1bd':'#197882',1);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      line(c,[[51,16],[51,-73]],'#532814',5);
      line(c,[[50,16],[50,-73]],'#e3ae66',1);
      for(const v of [-67,6])rounded(c,47,v,8,4,.6,'#e6b35c');
      const silk=c.createLinearGradient(33,0,63,0);
      for(let i=0;i<7;i++)silk.addColorStop(i/6,i%2?'#d3ac76ec':'#fff6e1ec');
      c.beginPath();c.moveTo(20,-56);c.lineTo(56,-73);
      c.quadraticCurveTo(59,-46,50,-19);c.lineTo(60,9);c.lineTo(40,16);
      c.quadraticCurveTo(36,4,46,-19);c.quadraticCurveTo(33,-24,20,-56);
      c.fillStyle=silk;c.fill();
      line(c,[[44,-19],[52,-20]],'#cb873c',4);
      line(c,[[44,-20],[52,-21]],'#ffe2a4',1.2);
      c.restore();
    }
    // Alternating sailcloth panels converge at a turned brass finial.
    const corners=rhombus(61,-70);
    polygon(c,corners,'#b18048');
    for(let i=0;i<4;i++){
      const [a,b]=corners[i],[m,n]=corners[(i+1)%4];
      const point=j=>[a+(m-a)*j/8,b+(n-b)*j/8];
      for(let j=0;j<8;j++){
        const [u,v]=point(j),[r,s]=point(j+1);
        const cloth=c.createLinearGradient(u,v,r,s);
        cloth.addColorStop(0,j%2?'#efc794':'#1a5a4d');
        cloth.addColorStop(.55,j%2?'#fff2d1':i<2?'#0b6369':'#22898a');
        cloth.addColorStop(1,j%2?'#e2b997':'#164d52');
        polygon(c,[[0,-117],[u,v],[r,s]],cloth);
        line(c,[[0,-117],[u,v]],'#f3d8999c',.8);
        if(i!==1&&i!==2)continue;
        polygon(c,[[u,v],[r,s],[r,s+7],[(u+r)/2,(v+s)/2+9],[u,v+7]],j%2?'#ebca90':'#165661');
        line(c,[[u,v],[r,s]],'#efb76b',1.2);
      }
    }
    oval(c,0,-118,3,5,'#e5a045');oval(c,-1,-119,1,2,'#fff4d8');
  });
}
