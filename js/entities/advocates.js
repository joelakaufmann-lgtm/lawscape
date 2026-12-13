// The fictional advocates wear the player wardrobe, with small brass-jointed
// helmets that carry the colors and shapes of their Information Desk portraits.
import { line, oval, polygon, rounded } from './robots.js';
import { shade } from '../engine/palette.js';

export const COUNSEL = [
  {id:'katyal', name:'Neal K. Katyal', side:'Private parties', shell:'#cd7b3d', coat:'#453943', tie:'#b32f42'},
  {id:'sauer', name:'D. John Sauer', side:'Federal parties', shell:'#c5cde0', coat:'#26375c', tie:'#e9b759'},
  {id:'gutman', name:'Benjamin N. Gutman', side:'State parties', shell:'#f2e4c2', coat:'#425563', tie:'#409a71'},
];

const ink='#101723', brass='#deab55';
function helmet(ctx,{id,shell}) {
  const dome=id==='katyal', narrow=id==='gutman', w=narrow?10:dome?14:13;
  const shadow=shade(shell,-.45),shine=shade(shell,.26);
  const alloy=ctx.createLinearGradient(-w,-11,w,9);
  for(const [k,c] of [[0,shadow],[.23,shell],[.41,shine],[.62,shell],[1,shadow]])alloy.addColorStop(k,c);
  if (dome) {
    oval(ctx,0,0,14.7,14.7,ink);
    oval(ctx,0,0,14,14,alloy);
    line(ctx,[[-11,-7],[-6,-11],[0,-12],[4,-11]],'#ffe4ac',1.2);
    line(ctx,[[-3,-13],[0,-8],[1,-2]],shadow,1);
    for(const x of [-7,-4,5,8])oval(ctx,x,8,.8,.8,brass);
  } else if (narrow) {
    polygon(ctx,[[-9,-14],[6,-18],[11,-15],[10,5],[4,15],[-6,11],[-11,4]],ink);
    polygon(ctx,[[-8,-13],[6,-17],[10,-14],[9,5],[4,14],[-5,10],[-10,4]],alloy);
    line(ctx,[[6,-16],[2,-9],[3,-3]],brass,1.5);
    polygon(ctx,[[9,4],[3,8],[4,13]],shadow);
  } else {
    const shape=[[-14,-8],[-8,-14],[8,-14],[14,-9],[13,7],[7,13],[-9,12],[-14,6]];
    polygon(ctx,shape,ink);
    polygon(ctx,shape.map(([x,y])=>[x*.95,y*.95]),alloy);
    line(ctx,[[-12,-6],[-7,-12],[7,-12]],'#fffbe5',1.2);
    polygon(ctx,[[-1,-13],[2,-13],[3,-4],[0,-4]],brass);
    line(ctx,[[-8,6],[-7,10],[5,11]],shadow,1);
  }
  for(const s of [1,-1]){
    const x=w*s;
    oval(ctx,x,1,s===-1?3.7:2.1,6,ink);
    oval(ctx,x,1,s===-1?3.1:1.5,5.4,brass);
    oval(ctx,x-.2,1,1.4,3.8,'#785333');
  }
  const visor=w-1;
  rounded(ctx,1-visor,-4.8,visor*2,10,3,'#594334');
  rounded(ctx,1.4-visor,-4,visor*2-.8,8.4,2.3,'#071623');
  line(ctx,[[3-visor,-3.2],[visor-1,-3.2]],'#55727e',.7);
  ctx.shadowColor='#41ffcc';ctx.shadowBlur=3;
  for(const x of [-1,1])rounded(ctx,1+x*(narrow?3.4:4.5),-2.3,2.4,5.1,1,'#85ffe2');
  ctx.shadowBlur=0;
  for(let i=0;i<4;i++)rounded(ctx,-1+i*1.6,6,.8,3,.3,ink);
}

export function counselLook(id) {
  const {coat,tie,shell}=COUNSEL.find(c=>c.id===id);
  return {counselBot:id,suit:coat,tie,shirt:'#fff5e3',shell,
    silhouette:id==='gutman'?'slim':id==='katyal'?'relaxed':'classic'};
}

export function drawCounselHead(ctx,id) {
  const def=COUNSEL.find(c=>c.id===id);
  ctx.save();
  rounded(ctx,-2.6,-66,5.2,6,.8,brass);
  line(ctx,[[-2.5,-63],[2.5,-63]],ink,.75);
  ctx.translate(.4,-71.4);
  ctx.scale(.59,.68);
  ctx.lineJoin='round';
  helmet(ctx,def);
  ctx.restore();
}
