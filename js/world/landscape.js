// The shoreline and movement grid use the same profile. The avenue's east
// tunnel still ends at tile 121, leaving a continuous pavement behind it.
export const BEACH_START = 123;
export const AVENUE_WIDTH = 131;
function shoreline(y) {
  return 126.1+.69*Math.sin(y*.68)+.22*Math.cos(y*1.49);
}
export function beachTile(x,y){
  return x>=shoreline(y)?'o':'d';
}

const beds=[
  [17,13,'Dwarf wheat','Potatoes','Golden heads of wheat rise over flowering potato plants.'],
  [26,12,'Swiss chard','Lettuce','Ruby stems and soft lettuce hearts line the path beside the fountain.'],
  [31,11,'Peas','Basil','Pea tendrils wrap around the brass lattice above a row of basil.'],
  [34,11,'Dwarf tomatoes','Peppers','A cluster of tiny red tomatoes and golden peppers brightens the walk.'],
  [31,13,'Strawberries','Radishes','White flowers, red berries and pink radish crowns crowd the edge of the bed.'],
];
export const STREET_BEDS=beds.map(([x,y,first,second,text])=>({
  type:'cropbed',x,y,first,second,title:first+' · '+second,text,
  interact:{label:first+' · '+second,action:'read_plaque',standAt:{x,y:y+1}},
}));

export function seeded(seed){
  let n=seed|0;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}

// Rasterize the many tiny grains, branches and stone inclusions once at
// double density. Never allocate DOM objects in the shared server model.
const scenery=new Map();
export function cachedArt(ctx,id,x,y,w,h,draw){
  if(typeof document==='undefined'){
    ctx.save();ctx.translate(x,y);draw(ctx);ctx.restore();return;
  }
  let canvas=scenery.get(id);
  if(!canvas){
    canvas=document.createElement('canvas');canvas.width=2*w;canvas.height=2*h;
    const c=canvas.getContext('2d');c.scale(2,2);draw(c);
    scenery.set(id,canvas);
  }
  ctx.drawImage(canvas,x,y,w,h);
}

function snow(ctx) {
  const rand=seeded(833);
  // A light dusting in the strip directly opposite Hardsell & Firestone.
  for(const [x,y,rx,ry] of [[40,38,35,20],[85,42,48,24],[128,54,30,17],[105,20,32,14],[39,76,20,8]]){
    ctx.fillStyle='#eef8ff9c';
    ctx.beginPath();
    for(let j=0;j<=100;j++){
      const a=j*Math.PI/50,r=.77+rand()*.25;
      ctx.lineTo(x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r);
    }
    ctx.fill();
    for(let j=0;j<440;j++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand())*1.12;
      ctx.fillStyle=j%4?'#f0faff90':'#b3cfef93';
      ctx.beginPath();ctx.ellipse(x+rx*r*Math.cos(a),y+ry*r*Math.sin(a),rand()*3+.3,rand()*1.5+.3,0,0,7);ctx.fill();
    }
  }
}

const sandWidth=(AVENUE_WIDTH-BEACH_START)*32, sandHeight=15*32;
function waveX(v,t=0,k=0){
  const beach=(shoreline(v/32+4.5)-BEACH_START+.5)*32;
  return beach+k+Math.sin(v*.065+t)*2+Math.cos(v*.195-t*.6)*1.35+3*Math.sin(t*.8+k*.085);
}
function coast(ctx,t,k){
  ctx.beginPath();
  for(let v=0;v<=sandHeight;v+=2)ctx.lineTo(waveX(v,t,k),v);
}
function drawBeach(ctx){
  const rand=seeded(5009);
  const sand=ctx.createLinearGradient(0,0,sandWidth*.55,0);
  sand.addColorStop(0,'#cb9660');sand.addColorStop(.26,'#f2c485');
  sand.addColorStop(.62,'#ffe5ad');sand.addColorStop(1,'#e8bf8a');
  ctx.fillStyle=sand;ctx.fillRect(0,0,sandWidth,sandHeight);
  for(let i=0;i<4200;i++){
    ctx.fillStyle=i%3?'#fff4c561':'#9f5b3736';
    ctx.fillRect(rand()*164,rand()*sandHeight,.25+rand()*1.7,.25+rand());
  }
  for(const [k,c] of [[-10,'#bf925e5c'],[-5,'#f6f8d296'],[0,'#abebda'],[12,'#6edbce']]){
    coast(ctx,0,k);ctx.lineTo(sandWidth,sandHeight);ctx.lineTo(sandWidth,0);ctx.closePath();ctx.fillStyle=c;ctx.fill();
  }
  ctx.save();
  coast(ctx,0,10);ctx.lineTo(sandWidth,sandHeight);ctx.lineTo(sandWidth,0);ctx.clip();
  const sea=ctx.createLinearGradient(80,0,sandWidth,0);
  sea.addColorStop(0,'#85e5ce');sea.addColorStop(.32,'#48cacc');sea.addColorStop(.67,'#117eab');sea.addColorStop(1,'#103b67');
  ctx.fillStyle=sea;ctx.fillRect(0,0,sandWidth,sandHeight);
  for(let i=0;i<1800;i++){
    const u=rand()*sandWidth,v=rand()*sandHeight;
    ctx.strokeStyle=i%3?'#c9fcff2b':'#054c7530';ctx.lineWidth=rand()*1.8;
    ctx.beginPath();ctx.moveTo(u,v);ctx.quadraticCurveTo(u+rand()*5,v+4,u+rand()*5,v+rand()*15);ctx.stroke();
  }
  ctx.restore();
  // A narrow retaining lip and recessed lights finish the artificial sea.
  for(const [width,color] of [[12,'#4a4544'],[9,'#93755e'],[5,'#dbbf84']]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.strokeRect(0,0,sandWidth,sandHeight);
  }
  ctx.fillStyle='#fcffe2';
  for(let i=8;i<sandHeight;i+=16)for(const u of [1,sandWidth-3])ctx.fillRect(u,i,2,4);
}
export function landscapeFloor(ctx,left,right,time){
  if(left<0 && right>-400){
    ctx.save();ctx.transform(1,.5,-1,.5,0,0);
    cachedArt(ctx,'office-snow',1.5*32,10.5*32,160,96,snow);
    ctx.restore();
  }
  if(right<(BEACH_START-20)*32)return;
  ctx.save();ctx.transform(1,.5,-1,.5,0,0);
  ctx.translate((BEACH_START-.5)*32,4.5*32);
  cachedArt(ctx,'beach',0,0,sandWidth,sandHeight,drawBeach);
  ctx.beginPath();ctx.rect(3,4,sandWidth-9,sandHeight-8);ctx.clip();
  for(const [k,width,col] of [[-1,5,'#fffdd97d'],[0,1.8,'#ffffffdf'],[4,1,'#ffffffad'],[17,1.4,'#eefdf894'],[35,.9,'#ebffff88'],[64,.9,'#ebffff4d']]){
    coast(ctx,time+k*.08,k);ctx.lineWidth=width;ctx.strokeStyle=col;
    if(k>0)ctx.setLineDash([4,6,2,1,11,2]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for(let i=0;i<150;i++){
    const v=i*23%sandHeight,x=waveX(v,time)+(i*i*17)%108;
    const r=Math.max(0,Math.sin(2*time+i*.96));
    ctx.fillStyle='#e4ffffaa';ctx.fillRect(x-1,v,4*r,1);ctx.fillRect(x,v-r,1,r*3);
  }
  ctx.restore();
}
