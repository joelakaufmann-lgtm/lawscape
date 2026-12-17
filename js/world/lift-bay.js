// Recess the Tudor doors into their own walnut wall bay. The jambs meet
// the adjacent window frame and the threshold meets the polished floor.
// Coordinates here run horizontally across the sloping wall, with y=0
// at the sill. All four rooms use the same door, indicator and call bell.
export function drawLiftBay(ctx,{bay:{w,h,mat:depth},level}) {
  const r=w/2;
  const strip=(left,top,width,height,fill)=>{
    ctx.fillStyle=fill;
    ctx.fillRect(left,top,width,height);
  };
  const metallic=(from,to,colors)=>{
    const g=ctx.createLinearGradient(from,0,to,0);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  };
  const walnut=metallic(-r,r,['#140905','#49200f','#230e08','#411c0e','#180a06']);
  const gold=metallic(-r,r,['#5e2c0d','#d58d41','#ffe59b','#aa5e24','#724020']);
  // A brass-edged carpet spans the full footprint of the old furniture,
  // including the planter on 2 that stood further out from the wall.
  ctx.save();
  ctx.transform(1,0,-1,1,0,0);
  const edge=r+1;
  const pile=ctx.createLinearGradient(0,0,0,depth);
  pile.addColorStop(0,'#230d0a');pile.addColorStop(.4,'#6b2a20');pile.addColorStop(1,'#411811');
  strip(-edge,-1,edge*2,depth+1,pile);
  for(let i=1;i<depth;i+=2)strip(-edge,i,edge*2,.45,'#f5b05226');
  for(const inset of [1.5,4]){
    ctx.strokeStyle=gold;ctx.lineWidth=inset===4?.6:1.3;
    ctx.strokeRect(inset-edge,inset,edge*2-2*inset,depth-2*inset);
  }
  ctx.restore();

  strip(-r,-h,w,h,walnut);
  // Rolled trim and full-height fluted pilasters, with no glazing behind the doors.
  for(const left of [-r,r-7]){
    strip(left,-h,7,h,metallic(left,left+7,['#210c07','#955126','#401708','#6d3517','#1f0e09']));
    strip(left+1.4,-h+5,.5,h-10,'#ffc168');
    strip(left+4.3,-h+9,.6,h-18,'#9e5524');
    for(const top of [-h+4,-h+9,-9,-4])strip(left,top,7,1.5,gold);
  }
  for(const top of [-h,-h+4,-3]){
    strip(-r,top,w,3,'#311207');
    strip(-r,top,w,1,gold);
  }
  const top=-h+8, height=h-137;
  strip(-r+10,top,w-20,height,'#1e0d09');
  ctx.strokeStyle=gold;ctx.lineWidth=1;
  ctx.strokeRect(-r+10,top,w-20,height);
  ctx.strokeRect(-r+12,top+2,w-24,height-4);
  const y=top+height/2;
  ctx.fillStyle=gold;ctx.font='bold '+Math.min(18,height-8)+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(level,0,y);
  for(const side of [-1,1]){
    strip(side*17-4,y,8,.8,gold);
    strip(side*17-1,y-1,2,3,gold);
  }
  strip(-30,-99,60,99,'#140907');
  strip(-30,-99,60,1.5,gold);
  strip(-30,-2,60,2,gold);
}
