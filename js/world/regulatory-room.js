// The atlas is rasterised once in the browser. Keep all motion on top of
// that surface so neither the room nor its server needs to traverse paths.
const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const tau = 2*Math.PI;

function gradient(ctx,x,y,w,h,...colors) {
  const fill = ctx.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
  return fill;
}
function disc(ctx,x,y,r,color){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function halo(ctx,x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,'#2ddfff00');
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function panel(ctx,x,y,w,h,r,color){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}

// A pair of three-way floorstanders. The shallow angle exposes the drivers
// while leaving a sliver of the walnut enclosure and its brass binding.
function driver(ctx,y,r,copper,beat=0){
  ctx.save();ctx.translate(0,y);ctx.scale(1,.86);
  const metal=gradient(ctx,0,-r,0,2*r,'#fff6d1','#84613b','#2b2525','#bd9363');
  disc(ctx,0,0,r,metal);
  disc(ctx,0,0,r-.9,'#030814');
  disc(ctx,0,0,r-2.4,gradient(ctx,0,-r,0,r*2,'#8394ac','#0e1421','#343c4a'));
  disc(ctx,0,0,r-3.7,'#050811');
  // The fixed outer surround frames a moving cone and center cap.
  ctx.translate(-.8*beat,beat*.65);
  const cone=copper ? ['#8f3712','#f79a44','#ffdc9d'] : ['#121928','#415774','#748a9d'];
  disc(ctx,0,0,r-4.2+beat*.5,gradient(ctx,-r,-r,r*2,r*2,...cone));
  disc(ctx,0,0,r*.34,'#050711');
  disc(ctx,0,0,r*.27,gradient(ctx,0,-r*.26,0,r*.5,'#a2b0ba','#181d29','#0b1220'));
  for(const i of [-1,1])for(const j of [-1,1])disc(ctx,i*(r-1.6)*.707,j*(r-1.6)*.707,.52,'#dbceb9');
  ctx.restore();
}

export function drawTower(ctx,x,y,prop,t,pulse=0){
  const beat=reduced?.matches ? 0 : pulse;
  ctx.save();ctx.translate(x,y);
  ctx.save();ctx.scale(1,.43);
  halo(ctx,0,4,62,'rgba(45,238,255,'+(.57+.26*beat)+')');
  ctx.restore();
  ctx.scale(.94,.94);
  // Extrude the side and top from the broad front baffle.
  ctx.save();ctx.transform(1,-.72,0,1,11,14);
  ctx.fillStyle=gradient(ctx,0,0,20,0,'#3c211c','#ae5b30','#66301e','#291a1e');
  ctx.fillRect(0,-118,20,114);
  ctx.fillStyle='#1c0b0c52';
  for(let i=2;i<20;i+=2.7)ctx.fillRect(i,-117,.9,111);
  ctx.fillStyle='#131929';ctx.fillRect(0,-7,21,7);
  ctx.fillStyle='#58e7ee';ctx.fillRect(0,-6,21,1.2);
  ctx.restore();
  ctx.save();ctx.transform(1,.28,-1,.72,31,-118.4);
  ctx.fillStyle=gradient(ctx,-38,0,38,19,'#2b2026','#845335','#d29656');
  ctx.fillRect(-38,0,38,20);
  ctx.fillStyle='#1a2030';ctx.fillRect(-37,15,36,5);
  ctx.restore();
  ctx.transform(1,.28,0,1,-8,8.68);
  panel(ctx,-19,-118,38,116,3,gradient(ctx,-19,0,38,0,'#dfa760','#482118','#91502a','#e8af70'));
  panel(ctx,-17.5,-117,35,113,3,gradient(ctx,0,-117,0,113,'#303845','#070d18','#132232'));
  // Silk tweeter, spun copper midrange and graphite bass cone.
  disc(ctx,0,-105,8,'#b19869');disc(ctx,0,-105,7.2,'#060e1c');
  disc(ctx,0,-105,4.9,'#373945');disc(ctx,0,-105,3.2,'#080d16');
  disc(ctx,0,-105,2.35,'#ffd68e');disc(ctx,-.65,-105.8,1,'#fffbe1');
  driver(ctx,-82,14,true);
  driver(ctx,-53,16.5,false,beat);
  panel(ctx,-11,-32,22,4,2,'#405065');
  panel(ctx,-11,-32,22,3.3,2,'#00050b');
  ctx.fillStyle='#ffd790';ctx.font='bold 6px Arial';ctx.textAlign='center';
  ctx.fillText('HiFi',0,-15);
  panel(ctx,-20,-7,40,7,1.5,'#09111f');
  ctx.fillStyle='#74fffa';ctx.fillRect(-20,-6,40,1.2+beat*.6);
  ctx.restore();
}

export function drawConsoleScreen(ctx,{action,label},t){
  const guide=action==='ray_guide';
  const accent=guide?'#85fff1':'#ffd17d';
  panel(ctx,-2,-55,96,56,3,'#060b14');
  panel(ctx,0,-54,92,53,2,accent);
  panel(ctx,1,-53,90,51,2,gradient(ctx,0,-54,80,55,'#153d53','#061728','#0f263f'));
  const phase=reduced?.matches ? 0 : t;
  halo(ctx,21,-35,27,guide?'#24ffd849':'#ffbb5e45');
  ctx.strokeStyle=accent;ctx.lineWidth=1.1;
  if(guide){
    ctx.strokeRect(13,-46,16,22);
    ctx.fillStyle=accent;
    for(let i=0;i<3;i++)ctx.fillRect(16,-42+i*3.5,i===2?6:10,1);
    disc(ctx,27,-27,4.3,'#ffbd60');
  }else{
    for(const width of [12,5+3*Math.sin(phase)]){
      ctx.beginPath();ctx.ellipse(21,-35,width,12,0,0,tau);ctx.stroke();
    }
    ctx.beginPath();ctx.ellipse(21,-35,12,5,0,0,tau);ctx.stroke();
  }
  for(let i=0;i<5;i++){
    ctx.fillStyle=i===0?accent:'#519bb0';
    ctx.fillRect(42,-45+i*5,29+9*Math.sin(i*1.5+phase*.5),i===0?2:1.35);
  }
  ctx.font='bold 12px Arial';ctx.fillStyle='#fff9dc';ctx.textAlign='center';
  ctx.fillText(label,46,-7,82);
}

const ticker=['US   AI reviews   18','EU   Drafts   06','SG   Filings   11',
  'AU   Notices   09','CA   Audits   04','UK   Briefs   12'];
function drawTicker(ctx,t){
  ctx.fillStyle='#060f21';ctx.fillRect(2,188,380,26);
  ctx.fillStyle='#408a98';ctx.fillRect(2,188,380,.8);
  // Only the invented counts scroll. The status flag is always in view.
  panel(ctx,6,192,91,19,3,'#ffbf63');
  ctx.font='bold 11px Arial';ctx.fillStyle='#1e1920';
  disc(ctx,15,201.5,2.9,'#84401d');ctx.fillText('SIMULATED',23,205);
  ctx.save();ctx.beginPath();ctx.rect(102,190,276,21);ctx.clip();
  ctx.font='bold 11px monospace';
  const stride=141, dx=t*19;
  for(let i=0;i<3;i++){
    const entry=(Math.floor(dx/stride)+i)%ticker.length;
    const x=105+i*stride-dx%stride;
    ctx.fillStyle=entry%2?'#92ffdc':'#d8f8ff';
    ctx.fillText(ticker[entry],x,205,125);
    disc(ctx,x+132,201.5,1.8,'#f5c56d');
  }
  ctx.fillStyle=gradient(ctx,102,0,10,0,'#060f21','#060f2100');
  ctx.fillRect(102,190,10,21);
  ctx.fillStyle=gradient(ctx,366,0,12,0,'#060f2100','#060f21');
  ctx.fillRect(366,190,12,21);
  ctx.restore();
}

export function drawMapWall(ctx,t,atlas){
  ctx.translate(0,-216);
  panel(ctx,-6,-6,396,228,4,gradient(ctx,0,0,375,210,'#86979b','#142b44','#ffaa58','#09212d','#618d9a'));
  panel(ctx,-4,-4,392,224,3,'#030913');
  panel(ctx,0,0,384,216,2,gradient(ctx,0,0,384,0,'#99ffef','#3498ce','#a4fff0'));
  ctx.fillStyle=gradient(ctx,0,0,384,0,'#12374d','#071326','#10445a');ctx.fillRect(1,1,382,214);
  ctx.textAlign='left';
  ctx.fillStyle='#95ffe5';
  for(let i=0;i<3;i++)ctx.fillRect(9+i*4,17-3*i,2,5+3*i);
  ctx.fillStyle='#edfcff';ctx.font='bold 16px Arial';ctx.fillText('Global Regulatory Map',28,22);
  ctx.fillStyle='#ffdc9a';ctx.font='bold 13px monospace';ctx.fillText('techieray',300,21);
  if(atlas){
    ctx.drawImage(atlas,2,30,380,158);
    let index=0;
    for(const [lon,lat] of Object.values(atlas.pins||{})){
      const x=2+380*(lon+180)/360,y=30+158*(86-lat)/150;
      const phase=reduced?.matches ? .5 : (t*.45+index++*.27)%1;
      halo(ctx,x,y,10,'#ffbe545c');
      ctx.strokeStyle='rgba(255,221,151,'+(1-phase)+')';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.arc(x,y,3+phase*8,0,tau);ctx.stroke();
    }
  }
  drawTicker(ctx,reduced?.matches ? 0 : t);
  // Throw a soft wash of screen light down the marble at the wall's foot.
  ctx.fillStyle=gradient(ctx,0,221,0,20,'#61faff69','#35e6ff00');
  ctx.fillRect(1,221,382,20);
}
