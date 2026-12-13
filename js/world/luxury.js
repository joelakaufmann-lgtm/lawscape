// Depot catalogue studies and the delivered objects use the same canvas art.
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

export function mansionModel(ctx) {
  ctx.save();
  // Cut limestone terraces, glazed galleries and a turquoise infinity pool.
  for (const [v,w,h] of [[20,75,32],[-12,62,26],[-38,43,14]]) {
    polygon(ctx,[[-w,v],[0,v+w*.46],[0,v+w*.46-h],[-w,v-h]],'#935c42');
    polygon(ctx,[[w,v],[0,v+w*.46],[0,v+w*.46-h],[w,v-h]],'#e6bb87');
    for (const s of [-1,1]) {
      ctx.save();ctx.transform(s,-.46,0,1,0,v+w*.46-h+4);
      ctx.fillStyle='#163343';ctx.fillRect(3,0,w-6,h-7);
      for(let x=5;x<w-6;x+=10) {
        ctx.fillStyle='#fcc577';ctx.fillRect(x,0,1.2,h-7);
        ctx.fillStyle='#80c6d134';ctx.fillRect(x+2,0,4,h-7);
      }
      ctx.restore();
    }
    polygon(ctx,[[-w-3,v-h],[0,v-h-w*.46],[w+3,v-h],[0,v-h+w*.46]],'#fff0c5');
    line(ctx,[[-w-3,v-h],[0,v-h+w*.46],[w+3,v-h]],'#ffcc76',2.3);
  }
  polygon(ctx,[[-37,-52],[0,-69],[37,-52],[0,-35]],'#2199b8');
  line(ctx,[[-24,-53],[-2,-42],[23,-54]],'#97ffeb',1.8);
  ctx.restore();
}

// A rooftop in the same numbered private room as the Tudor. The pool surface
// uses the same 64 × 32 projection as the movement grid.
export function terrace(ctx, t) {
  ctx.save();
  ctx.beginPath();ctx.moveTo(-256,144);ctx.lineTo(-256,-25);ctx.lineTo(0,-153);
  ctx.lineTo(288,-9);ctx.lineTo(288,161);ctx.lineTo(0,17);ctx.closePath();ctx.clip();
  const sky=ctx.createLinearGradient(0,-150,0,80);
  for(const [p,c] of [[0,'#13192d'],[.34,'#7b425a'],[.54,'#ed8056'],[.73,'#f4ab62'],[1,'#502b2f']])sky.addColorStop(p,c);
  ctx.fillStyle=sky;ctx.fillRect(-260,-160,560,340);
  for(let i=0;i<90;i++) oval(ctx,Math.sin(i*437.15)*270,Math.sin(i*137.68)*66-77,i%2?.45:1,.65,'#fff4d6ab');
  ctx.shadowColor='#ffae50';ctx.shadowBlur=35;oval(ctx,-92,-36,22,22,'#ffedb3');ctx.shadowBlur=0;
  for(let j=0;j<3;j++){
    const ridges=[[-270,200]];
    for(let x=-270;x<=310;x+=8)ridges.push([x,15+j*26+Math.sin(x*.042+j)*19+Math.sin(x*.16+j)*5]);
    polygon(ctx,[...ridges,[310,200]],['#a14736','#652d2b','#311e2b'][j]);
  }
  for(let i=0;i<48;i++){
    const x=i*12-260, y=39+Math.cos(i*4)*19;
    ctx.fillStyle='#312435';ctx.fillRect(x,y,11,120);
    for(let n=0;n<8;n++) if((i+n)%3) {ctx.fillStyle='#ffca84';ctx.fillRect(x+3,y+n*7+4,4,1.5);}
  }
  ctx.restore();
  for(const s of [-1,1]){
    const width=s<0?256:288;
    ctx.save();ctx.transform(s,.5,0,1,0,16);
    ctx.fillStyle='#44839852';ctx.fillRect(0,-48,width,48);
    for(let x=0;x<=width;x+=32) line(ctx,[[x,0],[x,-48]],'#ffdeb68c',1.4);
    line(ctx,[[0,-48],[width,-48]],'#ffdd91',2.6);
    line(ctx,[[0,-2],[width,-2]],'#483024',4);
    ctx.restore();
  }
  ctx.save();ctx.transform(1,.5,-1,.5,0,16);ctx.translate(5*32,32);
  rounded(ctx,-6,-6,108,140,9,'#735338');
  rounded(ctx,-5,-5,106,138,8,'#ffdfa7');
  const water=ctx.createLinearGradient(0,0,96,128);
  water.addColorStop(0,'#0b647b');water.addColorStop(.5,'#25bcce');water.addColorStop(1,'#087689');
  rounded(ctx,0,0,96,128,5,water);ctx.clip();
  for(let i=0;i<67;i++){
    const x=i*53%98+3*Math.cos(t+i),y=i*17%128;
    line(ctx,[[x,y],[x+4,y-2],[x+9,y+Math.sin(i+t)]],'#ccffff5e',.9);
  }
  ctx.restore();
}

export function poolDepth(zone, actor) {
  if (!zone.mansion) return 0;
  return Math.min(1, Math.max(0, Math.min(actor.x-5.5,8.5-actor.x,actor.y-1.5,5.5-actor.y)*2));
}
