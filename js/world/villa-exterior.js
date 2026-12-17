// Beach Front Villas. The street lot is three tiles wide and three deep.
// Project each storey from its seaward corner, leaving room for the walk.
import { line, oval, polygon } from '../entities/robots.js';
import { cachedArt, seeded } from './landscape.js';
import { beachPalm } from './planting.js';
import { goldPlaque } from './signs.js';

const slope=48/122;
function tint(c,x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function rect(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
function glow(c,x,y,r){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'#fff9bd');light.addColorStop(.19,'#ffb83499');light.addColorStop(1,'#ff8f1b00');
  rect(c,x-r,y-r,2*r,2*r,light);
}
function lamp(c,x,y){
  rect(c,x-2.5,y-7,5,14,'#573523');
  rect(c,x-1.8,y-6,3.6,12,'#ffcc60');
  rect(c,x-.9,y-6,1.8,12,'#fffce1');
  for(const dy of [-5,4])rect(c,x-2.2,y+dy,4.4,.8,'#995229');
  glow(c,x,y,18);
}
function palm(c,x,y,scale){
  oval(c,x,y,12,3.5,'#38241466');
  c.save();c.translate(x,y);c.scale(scale,Math.abs(scale));beachPalm(c,0,0,{x:125});c.restore();
}
function flowers(c,x,y,w,h){
  const r=seeded(Math.floor(x*127+y));
  oval(c,x,y,w,3,'#351a0e66');
  oval(c,x,y-4,w,h*.51,'#20442a');
  for(let i=0;i<w*12;i++){
    const u=r()*2-1,v=(h*r()+3)*Math.sqrt(1-u*u);
    const color=['#112e23','#23543d','#448045','#7aa448','#bac259'][Math.min(4,Math.floor(r()*3+v*1.9/h))];
    line(c,[[x+u*w,y-v+1],[x+u*(w+2.2),y-v-1-r()*2]],color,.9+r());
  }
  for(let i=-1;i<=1;i++){
    const a=x+i*w*.66,b=y-h*(.63+r()*.54);
    for(let j=0;j<28;j++){
      const u=a+r()*7-3.5,v=b+r()*5-2.5;
      oval(c,u,v,.6+r()*.48,.5+r()*.4,['#8e1640','#e02d68','#ff7284','#ffccd6'][j%4]);
    }
  }
}
// The face of a limestone terrace and the handrail follow the same rounded corner.
function edge(c,w,y,r){
  c.beginPath();c.moveTo(-w,y-w*slope);c.lineTo(-r,y-r*slope);
  c.quadraticCurveTo(0,y,r,y-r*slope);c.lineTo(w,y-w*slope);
}
function slab(c,y,w,h,r=12){
  const stone=tint(c,-w,0,w,0,'#b17f5c','#fff0d8','#efd2a4','#a37456','#e2b788');
  edge(c,w,y+h,r);c.lineTo(w,y-w*slope);c.lineTo(0,y-2*w*slope);
  c.lineTo(-w,y-w*slope);c.closePath();c.fillStyle=stone;c.fill();
  edge(c,w,y,r);c.lineTo(0,y-2*w*slope);c.closePath();
  c.fillStyle=tint(c,-w,y,w,y-2*w*slope,'#e9bd90','#ffe9ca','#cf9a70');c.fill();
  for(let u=-w+7;u<w;u+=10){
    const v=y-Math.max(Math.abs(u),r*.6)*slope;
    rect(c,u,v+2,.55,h-2,'#4a2b1938');
  }
  for(const [dy,sw,color] of [[h,1.5,'#422116'],[h-1,.85,'#f9ba64'],[2,1,'#aa6731'],[0,1.4,'#fffbe6']]){
    edge(c,w,y+dy,r);c.strokeStyle=color;c.lineWidth=sw;c.stroke();
  }
}
function railing(c,y,w,r=15){
  edge(c,w,y,r);c.lineTo(w,y-w*slope-13);c.lineTo(r,y-r*slope-13);
  c.quadraticCurveTo(0,y-13,-r,y-r*slope-13);c.lineTo(-w,y-w*slope-13);
  c.closePath();c.fillStyle=tint(c,-w,0,w,0,'#7de7fa5c','#15505d8a','#bcffff96','#163f53ac','#41bed46e');c.fill();
  for(const s of [-1,1])for(let x=r;x<=w;x+=18){
    const v=y-x*slope;
    rect(c,s*x-1,v-13,1.9,13,'#503a26');rect(c,s*x-1,v-13,.7,13,'#fff5c7');
    line(c,[[s*(x-5),v-10],[s*(x-8),v+2]],'#caffff6b',1.4);
  }
  for(const [dy,sw,col] of [[-12,2,'#553723'],[-13,1,'#ffebaa'],[-3,.65,'#ffffff8a']]){
    edge(c,w,y+dy,r);c.strokeStyle=col;c.lineWidth=sw;c.stroke();
  }
}

function opening(c,x,w,h,entrance){
  c.save();c.translate(x,0);
  const spring=w/2-h;
  c.beginPath();c.moveTo(0,0);c.arc(w/2,spring,w/2,Math.PI,Math.PI*2);c.lineTo(w,0);
  for(const [sw,col] of [[7,'#946140'],[5,'#ffe8bd'],[3.5,'#50301b'],[1.6,'#faaf50']]){
    c.lineWidth=sw;c.strokeStyle=col;c.stroke();
  }
  c.clip();
  const glass=entrance?['#782d13','#ffdf86','#d17835','#392727','#1f191e']:
    ['#112837','#245168','#6ea1b3','#f6ae69','#1a4156','#097786','#081630'];
  rect(c,0,-h,w,h,tint(c,0,-h,0,0,...glass));
  const r=seeded(723+Math.floor(x));
  if(!entrance){
    // Distant mountains and the sunlit water break up the reflection.
    for(let i=0;i<w;i+=.5){
      const height=3*Math.cos((x+i)*.24)+Math.sin((x+i)*.57)+r()*1.4;
      rect(c,i,-h*.5+height,.8,h*.1-height,'#863e3269');
    }
    for(let i=0;i<80;i++)rect(c,r()*w,-h*.4+r()*18,1+r()*5,.5,i%2?'#c3ffff5c':'#2135416b');
  }else{
    for(let i=0;i<11;i++)rect(c,0,-i*4,w,.7,'#5d362d55');
    for(const u of [w*.42,w*.58])rect(c,u,-h*.55,.8,5,'#ffe59e');
  }
  // Silhouettes behind each pane and a diagonal reflection across the glass.
  for(let i=0;i<8;i++){
    const top=-11-5*Math.sin(i*7+x);
    rect(c,i*w/8,top,w/8,-top,'#30192385');
    rect(c,i*w/8+1,top+2,1.2,2.6,'#ffdca49c');
  }
  for(const u of [-2,w*.63]){
    polygon(c,[[u,-h],[u+8,-h],[u-6,0],[u-10,0]],'#fff4cf33');
  }
  for(const s of [-1,1]){
    c.save();if(s<0){c.translate(w,0);c.scale(-1,1);}
    const hem=entrance?w*.23:w*.17;
    polygon(c,[[0,-h],[hem*1.5,-h],[hem*.53,-h*.32],[hem,0],[0,0]],tint(c,0,0,hem,0,'#6f331c','#ffbc6b','#ffdc92','#a95528'));
    for(let i=0;i<3;i++)line(c,[[hem*i*.4,-h],[hem*i*.13,-h*.32],[hem*i*.25,0]],'#ffdba585',.6);
    c.restore();
  }
  rect(c,0,-h,w,w/2,tint(c,0,-h,0,spring,'#452419','#c8702f','#ffe9a1'));
  for(let i=1;i<8;i++){
    const a=Math.PI*i/8;
    line(c,[[w/2,spring],[w/2+w*.5*Math.cos(a),spring-w*.5*Math.sin(a)]],'#50261d',1);
  }
  oval(c,w/2,spring,w*.18,w*.18,'#582817');oval(c,w/2,spring,w*.13,w*.13,'#ffc974');
  rect(c,0,spring,w,2.5,'#321a14');rect(c,0,spring,w,.8,'#e4ac5e');
  rect(c,w/2-1,spring,2,-spring,'#421c12');rect(c,w/2-1,spring,.6,-spring,'#eca763');
  if(entrance){
    for(const u of [w*.23,w*.77]){
      rect(c,u-1,spring,2,-spring,'#572719');
      rect(c,u-.5,spring,1,-spring,'#f6b46b');
      rect(c,u-8,-12,16,11,'#71331d');rect(c,u-6,-11,12,1,'#e5ab69');
    }
    for(const u of [w/2-3,w/2+3])rect(c,u,-28,1.2,11,'#ffdf77');
  }
  c.restore();
}
function floor(c,y,w,h,upper){
  for(const s of [-1,1]){
    c.save();c.transform(s,-slope,0,1,0,y);
    rect(c,0,-h,w,h,tint(c,0,-h,0,0,'#6e3c1c',s===1?'#b7835c':'#e8ba82',s===1?'#d5a374':'#ffe0af','#9e613f'));
    for(let v=0;v<h;v+=6)rect(c,0,-v,w,.55,'#5b342a44');
    const r=seeded(w+h);
    for(let i=0;i<1200;i++)rect(c,r()*w,-h*r(),.3+r(),.8,i%2?'#391c1033':'#fff6d633');
    const street=s===-1&&!upper;
    if(street){
      opening(c,w/2-21,42,h-7,true);
      for(const x of [14,w-14]){opening(c,x-6,12,h-11,false);lamp(c,x<20?x+10:x-10,-33);}
    }else{
      const pane=w/3-8;
      for(let i=0;i<3;i++)opening(c,4+i*w/3,pane,h-8,false);
    }
    for(const x of [0,w-4.5]){
      rect(c,x,-h,4.5,h,tint(c,x,0,x+4.5,0,'#9b6035','#ffe6ad','#fff1dc','#9b522f'));
      for(const dy of [-h+4,-h+6,-4,-3])rect(c,x-.4,dy,5.3,1.3,'#98562b');
    }
    rect(c,0,-h,w,13,tint(c,0,-h,0,13-h,'#41160599','#41160500'));
    for(const x of [w*.16,w*.5,w*.84]){
      glow(c,x,-h+2,11);oval(c,x,-h+2,2.5,.8,'#fff7cf');
    }
    c.restore();
  }
}

function rooftop(c){
  // Cedar pergola over the shade deck beside the infinity pool.
  c.save();c.transform(1,slope,-1,slope,0,-199);
  rect(c,0,0,90,90,'#9d6239');
  for(let i=0;i<30;i++)rect(c,0,i*3,90,2.5,i%2?'#bb8052':'#d7985f');
  rect(c,48,2,40,84,'#fff8e7');
  rect(c,50,4,36,80,tint(c,50,4,86,80,'#173e66','#16cbcf','#6affee','#077797'));
  const r=seeded(80);
  for(let i=0;i<110;i++){
    const u=51+r()*30,v=5+r()*76;
    line(c,[[u,v],[u+1,v-1],[u+3,v]],i%2?'#e1fffba6':'#01315c4f',.6);
  }
  for(const v of [30,53]){
    rect(c,8,v+2,31,13,'#4e2618');rect(c,10,v-1,30,12,'#ffebc3');
    rect(c,11,v-1,8,12,'#ffa660');rect(c,21,v-1,5,12,'#c53b28');
  }
  for(let v=20;v<80;v+=5)rect(c,0,v,45,2.7,'#3c211c47');
  c.restore();
  palm(c,22,-184,-.35);
  for(const [u,v] of [[4,14],[39,14],[4,72],[39,72]]){
    const x=u-v,y=-199+(u+v)*slope;
    rect(c,x-1.7,y-32,3.4,32,'#452218');rect(c,x-1.5,y-32,1,32,'#f9b868');
  }
  c.save();c.transform(1,slope,-1,slope,0,-231);
  for(const u of [1,38])rect(c,u,8,4,70,'#48271e');
  for(let v=7;v<=78;v+=5){
    rect(c,0,v,46,4,'#381d12');rect(c,0,v,46,2.5,'#f5c080');rect(c,0,v,46,.8,'#fff5d1');
  }
  c.restore();
  flowers(c,-71,-157,10,5);
}

function building(c){
  floor(c,62,100,80,false);
  slab(c,-10,114,7,31);
  floor(c,-26,84,91,true);
  railing(c,-10,114,31);
  for(const [x,y] of [[-83,-43],[83,-43],[-11,-18],[9,-18]])flowers(c,x,y,10,8);
  slab(c,-123,96,9,16);
  rooftop(c);
  railing(c,-123,96);
  for(let i=0;i<4;i++){
    const x=-43-i*3,y=44+i*2;
    polygon(c,[[x-20,y-8],[x-23,y-7],[x+17,y+9],[x+20,y+8]],i%2?'#ffebd4':'#cf9867');
    line(c,[[x-23,y-7],[x+17,y+9]],'#7a462b',.65);
  }
}
function grounds(c,built){
  slab(c,73,121,7,1);
  if(built)building(c);
  else{
    // The deed opens a landscaped plot before construction starts.
    polygon(c,[[-110,26],[0,-15],[110,26],[0,69]],tint(c,-90,0,98,0,'#3a7950','#95ac61','#335040'));
    for(const s of [-1,1])for(let i=1;i<=6;i++)flowers(c,s*i*15,-8+i*5.7,12,10);
    for(let i=0;i<5;i++){
      const x=-i*15,y=28+i*6;
      polygon(c,[[x-16,y-5],[x-27,y],[x+3,y+12],[x+14,y+7]],'#ffe8bb');
    }
    for(const [w,color] of [[41,'#74432c'],[39,'#f4cca2'],[35,'#0a5c78'],[33,'#42cbc0'],[25,'#1292a1']]){
      oval(c,0,26,w,w*slope,color);
    }
    for(let i=0;i<3;i++){
      oval(c,0,24-i*9,10-i*2,5,'#d0914b');
      oval(c,0,22-i*9,10-i*2,4,'#ffe5ae');
      if(i<2)rect(c,-2,13-i*9,4,8,'#9f623f');
    }
    for(const x of [-12,-7,7,12]){
      c.beginPath();c.moveTo(0,2);c.quadraticCurveTo(x*1.9,-16,x,25);c.strokeStyle='#c4ffffcc';c.lineWidth=1.6;c.stroke();
    }
    palm(c,48,10,-.54);palm(c,-54,10,.45);
  }
  for(let i=1;i<=6;i++)flowers(c,i*15,70-6*i,11,10);
  palm(c,83,36,-.61);palm(c,-93,34,-.48);
  for(const x of [-85,-12,57,88])flowers(c,x,69-Math.abs(x)*slope,12,9);
  for(const x of [-20,48]){
    const y=69-Math.abs(x)*slope;
    rect(c,x-3,y-21,6,22,'#633618');lamp(c,x,y-20);
  }
  goldPlaque(c,5,55,131,21,'Beach Front Villas',13.5);
}

export function drawVillas(ctx,x,y,built=true){
  cachedArt(ctx,built?'beach-villas':'redacre-grounds',x-132,y-240,264,324,c=>{
    c.translate(132,240);
    grounds(c,built);
  });
}
