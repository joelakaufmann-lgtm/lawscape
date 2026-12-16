import { cachedArt, seeded } from './landscape.js';
import { dusk } from '../day.js';
import { texture } from '../engine/habitat.js';

function oval(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
}
function stroke(c,x,y,u,v,color,width=1) {
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function poly(c,points,color) {
  c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();
}

// Recessed grow lights sit just above the soil line. A short wash lights
// the lower canopy. Keep the pools small enough to read the path at night.
const heights={tree:50,fir:53,palm:46,tropical:32,perennials:23,gardenisland:57,saguaro:46,succulent:25,cactus:31};
// Choose a stable size and lean for every planting. Keep the roots on
// their original tiles so the walking paths and shadows stay aligned.
export function plantShape(prop,zone='street'){
  const indoor=prop.type==='plant';
  if(!heights[prop.type]&&!indoor)return null;
  let seed=(prop.x*37+prop.y)*1009;
  if(indoor)for(const c of zone)seed=(Math.imul(seed,31)+c.charCodeAt(0))|0;
  const rand=seeded(seed);
  const height=(indoor ? .91 : .71)+rand()*.44;
  const flip=rand()<.5 && prop.type!=='perennials';
  const width=(.85+rand()*.29)*(flip?-1:1)*height;
  return {width,height,lean:(rand()-.5)*.15};
}

export function growLights(ctx,x,y,prop) {
  const h=heights[prop.type];
  if(!h)return;
  const wide=prop.type==='gardenisland', pair=prop.type==='perennials';
  x+=pair?17:0;y+=wide?26:pair?11:4;
  const radius=wide?36:pair?22:h>32?14:10, night=dusk();
  ctx.save();
  for(const side of [-1,1]){
    const u=x+radius*side,v=y+(pair?side*7:0);
    oval(ctx,u,v,6,2.8,'#253632');
    const wash=ctx.createRadialGradient(u,v,0,u,v,h*.92);
    wash.addColorStop(0,'#fffad9e0');wash.addColorStop(.22,'#ffd39766');wash.addColorStop(1,'#d4ff8300');
    ctx.fillStyle=wash;ctx.globalAlpha=.12+.8*night;ctx.beginPath();ctx.moveTo(u-5,v);ctx.lineTo(u-24,v-h);ctx.lineTo(u+24,v-h);ctx.lineTo(u+5,v);ctx.fill();
    if(night){
      const halo=ctx.createRadialGradient(u,v,1,u,v,radius+9);
      halo.addColorStop(0,'#fffcc5de');halo.addColorStop(1,'#ffbc4800');
      ctx.fillStyle=halo;ctx.globalAlpha=night;ctx.fillRect(u-46,v-46,92,92);
    }
    ctx.globalAlpha=.36+.64*night;
    oval(ctx,u,v-.6,4.5,1.45,'#fff6ac');
    oval(ctx,u,v-1,3,.8,'#fefff0');
    ctx.globalAlpha=1;
  }
  ctx.restore();
}

// Each cutout has its own root position. Scaling and leaning happen around
// the tile center, even for the palm with its off-center crown.
const foliage={
  palm:[65,0,510,635,265,626,156],
  fir:[680,0,523,635,958,628,156],
  pear:[30,640,578,614,287,1240,70],
  barrel:[613,658,641,578,917,1194,43],
};
export function drawFoliage(ctx,x,y,kind){
  const sheet=texture('dome-plants');
  if(!sheet)return false;
  const [u,v,w,h,rootX,rootY,size]=foliage[kind];
  const scale=size/h;
  ctx.drawImage(sheet,u,v,w,h,x-(rootX-u)*scale,y-(rootY-v)*scale,w*scale,size);
  return true;
}

// Fine, irregular boughs leave the snow on the ground, keeping both trees
// green against the white patch.
export function fir(ctx,x,y,prop){
  if(drawFoliage(ctx,x,y,'fir'))return;
  cachedArt(ctx,'fir'+prop.x,x-57,y-167,114,173,c=>{
    const rand=seeded(prop.x*951);
    const height=prop.x===2?157:131;
    c.translate(57,166);c.lineCap='round';
    stroke(c,0,-2,0,-height,'#422917',7);
    stroke(c,-2,-3,-2,-height*.6,'#976035',1.5);
    // Branches spiral around the trunk. The viewing angle exposes the
    // upper needles of the near branches and the dark lower branches behind.
    const shade=['#0c3028','#164036','#235443','#34654a','#507e55','#7e9b61','#afbb79'];
    for(let tier=0;tier<21;tier++){
      const progress=tier/21;
      const rad=3+39*Math.pow(1-progress,.72);
      const base=-31-(height-32)*progress;
      for(let j=0;j<6;j++){
        const angle=tier*2.4+j*1.045+rand()*.43;
        const dx=Math.cos(angle), dz=Math.sin(angle);
        const length=rad*(.64+.4*rand());
        const drop=2+rand()*9-8*progress;
        const brightness=2.3+rand()-.7*dx+.8*dz;
        const slope=length*.24*dz+drop;
        stroke(c,0,base,dx*length,base+slope,'#443a23',1.1);
        for(let k=0;k<18;k++){
          const t=k/18;
          const u=dx*length*t,v=base+slope*t+3*Math.sin(t*3.14);
          const twig=(.6+rand()*.6)*(2+(1-t)*9)*(1.1-.55*progress);
          for(let dir=-1;dir<=1;dir+=2){
            const edgeX=u+twig*(dx*.58+dir*dz),edgeY=v+twig*(dir*dx*.36+.7)-rand()*5;
            stroke(c,u,v,edgeX,edgeY,'#163624',1.4);
            for(let n=0;n<9;n++){
              const a=n/9;
              const h=u+(edgeX-u)*a,b=v+(edgeY-v)*a;
              const needle=rand()*5;
              const index=Math.min(6,Math.max(1,Math.floor(brightness+rand()*2-(k<5?1:0))));
              stroke(c,h,b,h+2*dx+dir*rand()*1.8,b+needle,shade[index-1],1.12);
              stroke(c,h,b,h+rand()*2.5*dir,b-needle,shade[index],.85);
              if(rand()>.58)stroke(c,h,b-needle,h+dx*1.6,b-needle-1.6,shade[Math.min(index+1,6)],.72);
            }
          }
        }
      }
    }
    for(let i=0;i<15;i++){
      const v=-height+i*1.6;
      for(let j=-1;j<=1;j+=2)stroke(c,0,v+2,j*rand()*(1+i*.5),v-5,'#537349',1.55);
    }
  });
}

function plant(c,x,y,kind,rand) {
  const wheat=kind==='Dwarf wheat';
  const vine=kind==='Peas'||kind==='Dwarf tomatoes'||kind==='Peppers';
  const radish=kind==='Radishes', berry=kind==='Strawberries', chard=kind==='Swiss chard';
  if(wheat) {
    for(let j=0;j<10;j++){
      const u=x+(rand()-.5)*13,v=y-14-rand()*14;
      stroke(c,x,y,u,v,'#b69a47',.85);
      for(let n=0;n<5;n++)oval(c,u+(n%2?1:-1),v-n*1.35,1,2.3,n%2?'#e6a333':'#ffdf71',n%2?.56:-.56);
    }
    return;
  }
  if(radish)oval(c,x,y-1,3.8,3,'#f55469');
  const height=(vine?27:chard?15:berry||radish?6:11)+rand()*(vine?14:7);
  stroke(c,x,y,x+1,y-height,chard?'#eb5353':'#527637',1.6);
  const colors=chard?['#542f42','#903d49','#446738']:kind==='Lettuce'?['#85ba3e','#b6dd61','#d8e581']:['#24553a','#528f39','#92bd4d'];
  for(let j=0;j<12;j++){
    const a=(j%2?-1:1)*(.5+rand()*.8);
    const u=x+Math.sin(a)*4,v=y-3-(height-3)*j/11;
    const size=3+rand()*3.5;
    oval(c,u+.8,v+.6,2.9,size,'#163724',a);
    oval(c,u,v,2+rand()*1.6,size,colors[j<4?0:j<9?1:2],a);
    stroke(c,u-Math.sin(a)*size,v+Math.cos(a)*size,u,v,chard?'#f87778':'#d6f68599',.65);
  }
  const fruit=berry?'#f1293b':kind==='Dwarf tomatoes'?'#f34124':kind==='Peppers'?'#ffbb22':null;
  if(fruit)for(let j=0;j<3;j++){
    const u=x+(j===0?-5:j===1?5:0),v=y-4-rand()*height;
    oval(c,u,v,2.6,kind==='Peppers'?4.1:2.9,'#882f1e');
    oval(c,u-.3,v-.8,2.55,kind==='Peppers'?4:2.55,fruit);
    oval(c,u-1,v-2,1,.8,'#fffbd1');
  }
  if(kind==='Potatoes'||kind==='Peas'||berry){
    for(let j=0;j<5;j++)oval(c,x+Math.sin(j*1.26)*1.8,y-height-3+Math.cos(j*1.26)*1.8,1.4,1.4,berry?'#fff9dd':'#f2cbff');
    oval(c,x,y-height-3,1,1,'#e3a738');
  }
}

// Source rectangles include a narrow clear gutter around each canopy.
// All five copper boxes share the same front corner on the walking grid.
const cropFrames={
  'Dwarf wheat':[8,69,494,419],
  'Swiss chard':[504,88,506,400],
  Peas:[1019,6,509,482],
  'Dwarf tomatoes':[175,521,531,437],
  Strawberries:[788,556,548,402],
};
const bedWidth=112, bedLeft=-36, bedBottom=31;

// The general column of elevated hit tiles can catch clicks on the road
// behind a low crop. Follow the slope of the box and its actual canopy.
export function cropHit(renderer,prop,mx,my){
  const origin=renderer.worldToScreen(prop.x,prop.y);
  const u=(mx-origin.x)/renderer.viewScale-bedLeft;
  const v=bedBottom-(my-origin.y)/renderer.viewScale;
  const [,,w,h]=cropFrames[prop.first];
  const bottom=Math.max((90-u)*.35,u-90)-3;
  const top=bedWidth*h/w-Math.max(0,u-44)*.47;
  return u>=0 && u<=bedWidth && v>=bottom && v<=top;
}

export function cropIllustration(ctx,x,y,p){
  const sheet=texture('kitchen-garden');
  if(sheet){
    const [u,v,w,h]=cropFrames[p.first],height=h*bedWidth/w;
    ctx.drawImage(sheet,u,v,w,h,x+bedLeft,y+bedBottom-height,bedWidth,height);
    return;
  }
  cachedArt(ctx,'crop'+p.first,x-42,y-74,132,116,c=>{
    const rand=seeded(p.x*300+p.y);
    c.translate(42,74);
    poly(c,[[-34,0],[40,29],[40,18],[-34,-11]],'#76412a');
    poly(c,[[40,29],[74,16],[74,5],[40,18]],'#412a21');
    poly(c,[[-34,-11],[0,-24],[74,5],[40,18]],'#e1ac63');
    poly(c,[[-30,-11],[0,-22],[70,5],[40,16]],'#40251b');
    for(const [u,v,w] of [[-33,-6,40],[40,23,73]]){
      const end=u<0?23:10;
      stroke(c,u,v,w,end,'#392724',6);
      stroke(c,u,v,w,end,'#d8aa53',3.5);
      stroke(c,u,v,w,end,'#fffbd1',2);
    }
    if(p.first==='Peas'){
      for(let k=0;k<=4;k++)stroke(c,k*8,-19+k*3,k*8,-62+k*3,'#e8b565',1.6);
      for(let j=0;j<6;j++)stroke(c,0,-62+j*7,32,-50+j*7,'#af8242',1.15);
    }
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const u=i*8.5-j*8, v=i*3.45+j*3.3;
      plant(c,u-1,v-19,i<4?p.first:p.second,rand);
    }
  });
}

export function cropBed(ctx,x,y,p){
  // Ground the long copper base with a narrow contact shadow.
  ctx.save();
  ctx.translate(x,y);
  poly(ctx,[[-36,1],[55,34],[79,9],[33,-6]],'#20151140');
  poly(ctx,[[-34,1],[54,32],[77,8],[33,-6]],'#20151160');
  ctx.restore();
  cropIllustration(ctx,x,y,p);
  const night=dusk();
  if(!night)return;
  ctx.save();
  for(const [u,v] of [[-17,-4],[11,5],[38,15]]){
    const g=ctx.createRadialGradient(x+u,y+v,0,x+u,y+v,20);
    g.addColorStop(0,'#fffab8aa');g.addColorStop(1,'#ffe16f00');
    ctx.globalAlpha=.86*night;ctx.fillStyle=g;ctx.fillRect(x+u-20,y+v-20,40,40);
  }
  ctx.restore();
}

export function beachPalm(ctx,x,y,prop){
  if(drawFoliage(ctx,x,y,'palm'))return;
  cachedArt(ctx,'palm'+prop.x,x-70,y-161,154,168,c=>{
    const rand=seeded(32452+prop.x);
    c.translate(70,160);c.lineCap='round';
    for(let i=0;i<33;i++){
      const u=17*Math.sin(i*.056),v=-i*3.3;
      oval(c,u,v,6.7-.08*i,4.8,'#52311d',.12);
      oval(c,u-1,v-1,5.3-.08*i,3.7,'#b37947',.25);
    }
    for(const [dx,dy] of [[-21,-31],[14,-27],[-58,10],[58,1],[-69,29],[60,28],[-43,53],[32,38],[-13,43]]){
      const green=dy>20?'#32773c':'#599344';
      const direction=Math.sign(dx);
      for(let i=0;i<44;i++){
        const f=i/44;
        const u=16+dx*f,v=-108+dy*f-19*Math.sin(Math.PI*f);
        const length=(9+rand()*14)*Math.sin(Math.PI*f);
        const span=direction*length*(i%2?.6:.15);
        stroke(c,u,v-1,u+span,v+length+rand()*5,'#153f2a',1.9);
        stroke(c,u,v,u+span+1,v+length,green,1.35);
        if(i%2===0)stroke(c,u,v-1,u+span+3,v+length*.72,'#acc76a',.83);
        stroke(c,u,v-1,u+direction*1.6,v-1,'#c0c46f',1.3);
      }
    }
    for(let i=0;i<4;i++)oval(c,7+i*4,-104+rand()*6,3.7,4.5,i%2?'#72502b':'#9f7a36');
  });
}

export function parasol(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  oval(ctx,13,5,38,14,'#7c4c325e');
  stroke(ctx,0,0,0,-64,'#724022',3.4);
  stroke(ctx,-1,0,-1,-64,'#fff2b4',1.6);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+Math.PI/6;
    ctx.beginPath();ctx.moveTo(0,-67);ctx.lineTo(Math.cos(a)*39,12*Math.sin(a)-45);
    ctx.quadraticCurveTo(Math.cos((a+b)/2)*43,Math.sin((a+b)/2)*13-37,Math.cos(b)*39,Math.sin(b)*12-45);
    ctx.closePath();ctx.fillStyle=i%2?'#fff0d0':i>6?'#c13a2c':'#f56544';ctx.fill();
  }
  oval(ctx,0,-67,3.5,2.7,'#ffdb71');
  ctx.restore();
}

// Distinct formations with layered sediment, dark broken basalt, wind-cut
// ochre spires and iron-rich rubble. Locations seed stable profiles.
export function rock(ctx,x,y,p){
  const kind=(p.variant??0)%5, seed=p.x*1033+p.y;
  cachedArt(ctx,'stone'+seed,x-48,y-86,96,106,c=>{
    const rand=seeded(seed);
    c.translate(48,86);
    const colors=[
      ['#78422e','#9f4e2b','#d9854b','#ffbc75'],
      ['#30272a','#553c3c','#845744','#bd8063'],
      ['#873b20','#bd602a','#ea9450','#ffc16e'],
      ['#583332','#8b5140','#c77858','#f3a581'],
      ['#443039','#62382d','#99503a','#d49862'],
    ][kind];
    function fragment(x,y,w,h) {
      const left=x-w,right=x+w, top=y-h, peak=x+w*(rand()-.5)*.7;
      const cap=top+rand()*h*.26;
      const points=[[left,y-2],[left+w*.18,top+h*.33],[peak-w*.43,cap],[peak+w*.28,top],[right-w*.29,top+h*.22],[right,y-4],[x+w*.35,y+h*.1],[x-w*.65,y+1]];
      const split=[peak+w*.13,cap+h*.29];
      poly(c,points,colors[0]);
      poly(c,[points[0],points[1],points[2],split,points[7]],colors[2]);
      poly(c,[points[7],split,points[4],points[6]],colors[1]);
      poly(c,[points[1],points[2],points[3],points[4],split],colors[3]);
      c.save();c.clip();
      for(let i=0;i<w*2;i++)oval(c,left+rand()*w*2,top+rand()*h*.48,.8,.45,'#64251345');
      c.restore();
      poly(c,points,'#0000');c.save();c.clip();
      for(let i=0;i<3*w;i++) {
        const u=left+rand()*w*2,v=top+rand()*h;
        oval(c,u,v,rand()*1.7,rand()*.98,i%3?'#210c0a30':'#ffd9b23d',-.26);
      }
      if(kind===0||kind===3||kind===2)for(let n=0;n<7;n++){
        const v=top+(n+1)*h*.145;
        c.beginPath();c.moveTo(left,v);c.lineTo(peak,v+2);c.lineTo(right,v-3);
        c.strokeStyle=n%2?'#f4c19085':'#47160790';c.lineWidth=rand()*1.4+.25;c.stroke();
      }
      c.restore();
    }
    if(kind===2){
      fragment(10,-6,14,47+rand()*22);fragment(-10,-1,13,36+rand()*20);
    }else if(kind===1||kind===4){
      for(let i=0;i<6;i++)fragment(rand()*42-22,-8+i*2.3,6+rand()*11,8+rand()*23);
    }else{
      fragment(4,-5,18+rand()*12,18+rand()*22);fragment(-16,2,12,12+rand()*11);
    }
    for(let i=0;i<8;i++)fragment(rand()*64-32,rand()*8+3,2+rand()*4,3+rand()*4);
  });
}
