// Centered in the caller's coordinate system, including angled cabinet and wall faces.
export function goldPlaque(ctx,x,y,w,h,caption,size) {
  ctx.save();
  ctx.translate(x-w/2,y-h/2);
  const lines=Array.isArray(caption)?caption:[caption];
  const bevel=Math.min(2,h*.085), radius=bevel*1.75;
  const gold=ctx.createLinearGradient(0,h,w*.92,-h);
  ['#ac6d27','#f7cd78','#ffedb0','#da9a42','#ffe396','#be772a'].forEach((color,i)=>gold.addColorStop(i/5,color));
  ctx.beginPath();ctx.roundRect(0,0,w,h,radius);
  ctx.fillStyle=gold;ctx.fill();
  ctx.lineWidth=bevel;ctx.strokeStyle='#40240d';ctx.stroke();
  ctx.lineWidth=bevel*.6;ctx.strokeStyle='#fff3bc';
  ctx.strokeRect(bevel*.72,bevel*.72,w-bevel*1.44,h-bevel*1.44);
  ctx.lineWidth=bevel*.46;ctx.strokeStyle='#7a441c';
  ctx.strokeRect(bevel*1.45,bevel*1.45,w-bevel*2.9,h-bevel*2.9);
  for (const u of [bevel*3,w-bevel*3]) {
    for(const [offset,color] of [[.35,'#fff3b2'],[0,'#734119']]){
      ctx.beginPath();ctx.arc(u,h/2+bevel*offset,bevel*.67,0,Math.PI*2);
      ctx.fillStyle=color;ctx.fill();
    }
  }
  ctx.font='bold '+size+'px Georgia, serif';
  ctx.textBaseline='middle';ctx.textAlign='center';
  lines.forEach((line,i)=>{
    const v=h/2+(i-(lines.length-1)/2)*size*1.07+size*.05;
    ctx.fillStyle='#fff4c1';ctx.fillText(line,w/2,v+size*.07,w-bevel*9);
    ctx.fillStyle='#311904';ctx.fillText(line,w/2,v,w-bevel*9);
  });
  ctx.restore();
}
