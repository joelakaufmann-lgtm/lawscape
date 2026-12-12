// Draw and hit-test the same left wall plane. The board sits above the
// open aisle, so a click under it can still target a desk or an attorney.
const width=306, height=145, lift=184;
const u=.56, v=11.35;
export function insideHoursWall(renderer,mx,my) {
  const a=renderer.worldToScreen(u,v), k=renderer.viewScale;
  const x=(mx-a.x)/k, y=(my-a.y)/k+x*.5+lift;
  return x>=0 && x<=width && y>=0 && y<=height;
}

function elapsed(ms) {
  const s=Math.floor((ms||0)/1000);
  return [Math.floor(s/3600), Math.floor(s/60)%60, s%60].map(n=>String(n).padStart(2,'0')).join(':');
}

export function drawHoursWall(ctx,ox,oy,prop) {
  const entries=prop.entries||[];
  const accent='#84e9ce', gold='#ffd499';
  ctx.save();
  // Anchor is grid (0,2).
  ctx.transform(1,-.5,0,1,ox+(u-v+2)*32,oy+(u+v-2)*16-lift);
  const label=(str,x,y,size,color,align='left',limit=width-24,face='monospace')=>{
    ctx.fillStyle=color;ctx.textAlign=align;ctx.font='bold '+size+'px '+face;
    ctx.fillText(str,x,y,limit);
  };
  ctx.shadowBlur=12;ctx.shadowColor='#000';
  ctx.fillStyle='#2a2019';ctx.fillRect(-4,-5,width+9,height+11);
  ctx.shadowBlur=0;
  ctx.lineWidth=2;ctx.strokeStyle='#d49b56';ctx.strokeRect(-2,-2,width+4,height+4);
  const screen=ctx.createLinearGradient(0,0,width,height);
  screen.addColorStop(0,'#173536');screen.addColorStop(.6,'#071c24');screen.addColorStop(1,'#0c2e32');
  ctx.fillStyle=screen;ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#65c5ae';ctx.lineWidth=1;ctx.strokeRect(3,3,width-6,height-6);
  label('BILLABLE HOURS',13,25,19,'#fff3d8','left',200,'Georgia');
  label('HIGH SCORES',width-13,24,11,accent,'right');
  ctx.fillStyle='#94c7ad65';ctx.fillRect(12,32,width-24,1);
  if (!entries.length) {
    label('No scores yet',width/2,74,16,gold,'center',width-38,'Georgia');
    label('Open BarMail to start the clock',width/2,94,11,'#bee0d8','center');
  } else {
    entries.slice(0,4).forEach((entry,i)=>{
      const y=50+i*19;
      const color=i===0?gold:entry.you?accent:'#ecf6f5';
      label(String(i+1).padStart(2,'0'),14,y,11,accent);
      label(entry.name,42,y,13,color,'left',162,'Arial');
      label(elapsed(entry.billableMs),width-14,y,13,color,'right');
      ctx.fillStyle='#bfffe91a';ctx.fillRect(14,y+5,width-28,1);
    });
  }
  ctx.fillStyle='#133b3e';ctx.fillRect(7,118,width-14,20);
  label('FULL STANDINGS  ›',14,132,10,accent);
  label(prop.current ? 'YOU  '+elapsed(prop.current()) : 'HARDSELL & FIRESTONE',width-14,132,10,'#f5c589','right');
  ctx.restore();
}
