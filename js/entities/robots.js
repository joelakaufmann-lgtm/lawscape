// Original character art.
export function line(ctx, points, color, width=1) {
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round'; ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
}
export function rounded(ctx,x,y,w,h,r,color) { ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill(); }
export function oval(ctx,x,y,rx,ry,color) { ctx.fillStyle=color; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); }
export function polygon(ctx,points,color) { ctx.fillStyle=color; ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill(); }

// Court records staff. Nora has brass readers and a green casebook. Mateo
// has a red scanning visor, a bow tie and a stack of tabbed slip opinions.
export function drawLawClerk(ctx,x,y,t,id,facing,walking) {
  const nora=id==='nora', enamel=nora?'#1a8079':'#9c3945', trim=nora?'#ffc16a':'#cfe4ed';
  const ink='#172535', light='#f5e8ca', glow=nora?'#79ffed':'#ffe186';
  const step=walking?Math.sin(t*11):0;
  ctx.save();
  ctx.translate(x,y);
  oval(ctx,0,0,15,4,'#11182955');
  ctx.scale(facing<0?-1:1,1);
  for(const s of [-1,1]){
    const foot=s*6+s*step*3, lift=Math.min(0,s*step*5);
    line(ctx,[[s*5,-28],[foot,-6+lift]],ink,6);
    rounded(ctx,foot-3,-17+lift,6,10,2,trim);
    rounded(ctx,foot-4,-8+lift,10,8,3,ink);
    rounded(ctx,foot-3,-8+lift,9,5,2,enamel);
  }
  ctx.translate(0,Math.sin(t*3)*.7-Math.abs(step)*1.5);
  rounded(ctx,-6,-54,12,12,3,ink);
  rounded(ctx,-11,-47,22,24,6,ink);
  rounded(ctx,-10,-47,20,21,5,enamel);
  polygon(ctx,[[-8,-47],[8,-47],[0,-35]],light);
  if(nora)oval(ctx,0,-42,3,3,trim);
  else for(const s of [-1,1])polygon(ctx,[[0,-43],[s*6,-46],[s*6,-40]],'#422039');
  for(const s of [-1,1]){
    line(ctx,[[s*11,-41],[s*15,-32],[s*9,-24]],ink,5);
    oval(ctx,s*11,-41,3.8,4,trim);
    oval(ctx,s*15,-32,2.5,2.6,trim);
  }
  ctx.save();ctx.rotate(-.16);
  rounded(ctx,-6,-35,20,15,1,ink);
  rounded(ctx,-5,-34,18,13,1,nora?'#175047':'#dca96c');
  rounded(ctx,-3,-34,16,2,.5,light);
  for(let i=0;i<3;i++)rounded(ctx,nora?-1:1,-30+i*3,nora?10-i*2:13,1,.5,nora?trim:light);
  if(!nora)for(let i=0;i<2;i++)rounded(ctx,13,-30+i*4,3,2,.5,i?enamel:'#58b9c4');
  ctx.restore();
  for(const s of [-1,1])oval(ctx,s*9,-25,3,3,trim);
  ctx.translate(0,Math.sin(t*2)*.6);
  line(ctx,[[-8,-68],[-11,-78]],ink,2);
  oval(ctx,-11,-78,2.7,2.7,trim);
  oval(ctx,-11,-78,1.6,1.6,glow);
  rounded(ctx,-15,-70,30,21,nora?10:5,ink);
  rounded(ctx,-14,-71,28,20,nora?9:5,nora?light:'#95acbc');
  rounded(ctx,-11,-67,24,13,5,ink);
  rounded(ctx,-17,-64,5,10,2,enamel);
  if(nora)line(ctx,[[-4,-61],[8,-61]],trim,1.5);
  for(const eye of [-4,7]){
    if(nora){
      oval(ctx,eye,-61,5.5,5.6,trim);
      oval(ctx,eye,-61,4.3,4.4,ink);
    }
    oval(ctx,eye+.5,-61,1.8,Math.sin(t*2.8)>.985?.5:3,glow);
  }
  if(!nora)rounded(ctx,-10,-66+9*(.5+.5*Math.sin(t*3)),22,1,1,'#ff715eaa');
  ctx.restore();
}

// A wheeled courier in its van's livery. The parcel rides between the forks.
export function drawCourier(ctx, x, y, t, color) {
  ctx.save();
  ctx.translate(x,y);
  oval(ctx,0,1,15,4,'#26191166');
  for (const side of [-1,1]) {
    rounded(ctx,side*8-3,-10,6,11,2,'#1e2629');
    rounded(ctx,side*8-2,-7+Math.sin(t*19),4,1,0.5,'#768186');
  }
  ctx.translate(0,Math.sin(t*9)*0.5);
  rounded(ctx,-9,-22,18,19,5,'#273846');
  rounded(ctx,-10,-24,20,18,5,color);
  rounded(ctx,-7,-28,14,7,2,'#1b2b34');
  line(ctx,[[-7,-35],[-9,-44]],'#283849',1.6);
  oval(ctx,-9,-44,2,2,'#ffca6d');
  rounded(ctx,-11,-40,23,15,6,'#ece3cd');
  rounded(ctx,-8,-38,19,10,4,'#13252d');
  for (const side of [-1,1]) {
    rounded(ctx,side*4,-35,2.6,4,1.3,'#80fff1');
    line(ctx,[[side*9,-21],[side*13,-15],[side*9,-11]],'#223641',4);
    oval(ctx,side*9,-21,3,3,'#f2e5ce');
  }
  rounded(ctx,-8,-22,17,12,1,'#ac6c39');
  polygon(ctx,[[-8,-22],[6,-22],[9,-25],[-5,-25]],'#ffdb91');
  rounded(ctx,-8,-22,14,12,1,'#e8aa60');
  rounded(ctx,-2,-22,3,5,0.5,'#fbeac3');
  rounded(ctx,-7,-14,5,3,0.5,'#fff1d6');
  rounded(ctx,-10,-11,21,2,1,'#1c3037');
  ctx.restore();
}

export function drawRobotButler(ctx,x,y,t,tray='drink') {
  ctx.save(); ctx.translate(x,y);
  oval(ctx,0,2,15,5,'#10191840');
  for (const side of [-1,1]) {
    rounded(ctx,side*4-2.5,-36,5,32,2,'#20282e');
    line(ctx,[[side*4,-32],[side*4,-5]],'#596468',.7);
    rounded(ctx,side*4-3,-4,9,4,1.5,'#111b23');
  }
  polygon(ctx,[[-10,-58],[10,-58],[8,-36],[10,-22],[3,-27],[0,-34],[-3,-27],[-10,-22],[-8,-36]],'#18232a');
  polygon(ctx,[[-4,-60],[4,-60],[5,-38],[-5,-38]],'#eee9da');
  polygon(ctx,[[-5,-60],[-9,-55],[-4,-47],[0,-38],[-2,-54]],'#3c464c');
  polygon(ctx,[[5,-60],[9,-55],[4,-47],[0,-38],[2,-54]],'#303b43');
  for (let yy=-48;yy<-37;yy+=4) oval(ctx,0,yy,.7,.7,'#b9a66c');
  polygon(ctx,[[-1,-56],[-4,-58],[-4,-54],[0,-55],[4,-54],[4,-58],[1,-56]],'#101a22');
  line(ctx,[[-9,-56],[-13,-44],[-10,-34]],'#293841',5);
  oval(ctx,-10,-32,2.3,3.4,'#f5f0dd');
  line(ctx,[[9,-56],[14,-44],[23,-43]],'#293841',5);
  oval(ctx,23,-42,3.2,2,'#f5f0dd');
  if (tray==='tailor') {
    // Tape measure draped over the shoulders and a folded swatch.
    line(ctx,[[-6,-38],[-7,-56],[-4,-60],[5,-60],[8,-57],[7,-31]],'#ffca62',2.8);
    for(let i=0;i<8;i++) line(ctx,[[6,-33-i*3],[7.8,-33-i*3]],'#624220',.6);
    for(let i=0;i<3;i++)rounded(ctx,16,-47-i*3,15,3,1,['#7b3457','#d5ae83','#344e5d'][i]);
  } else {
    oval(ctx,25,-46,12,3,'#8faaa9');
    line(ctx,[[14,-47],[35,-47]],'#e0e4cd',1.2);
  }
  if (tray==='dinner') {
    oval(ctx,25,-48,10,2.4,'#f8e9d1');oval(ctx,23,-50,6.2,2.5,'#648647');
    oval(ctx,29,-50.5,1.8,1.3,'#d8b071');oval(ctx,31,-49.2,2,1,'#7c995f');
  } else if (tray==='menu') {
    polygon(ctx,[[18,-48],[27,-51],[32,-49],[23,-46]],'#90413a');
    line(ctx,[[21,-48.5],[26,-50]],'#dfbf85',.7);
  } else if (tray==='coffee') {
    oval(ctx,30,-51,3,2.5,'#ffecd4');oval(ctx,30,-51,1.8,1.5,'#644c3d');
    rounded(ctx,20,-55,9,8,2,'#fff3de');oval(ctx,24.5,-54,4,1.2,'#683820');
    line(ctx,[[24,-57],[25+Math.sin(t*3),-61],[24,-65]],'#fff4e3a1',1);
  } else if (tray==='drink') {
    rounded(ctx,24,-60,6,12,1,'#abc8c67a');
    rounded(ctx,25,-55,4,6,1,'#ae7134');
    line(ctx,[[25,-59],[25,-51]],'#e3eeeb',.7);
  }
  rounded(ctx,-2,-66,4,7,1,'#9eafaf');
  rounded(ctx,-7,-80,14,16,4,'#9eafb0');
  rounded(ctx,-5.7,-78.7,11.4,11.5,3,'#c9d5cd');
  rounded(ctx,-5,-75,10,4,1.5,'#223f45');
  const glow=.65+Math.sin(t*1.3)*.15;
  ctx.globalAlpha=glow; line(ctx,[[-3.5,-73],[-1.5,-73]],'#a6eee0',1.2); line(ctx,[[1.5,-73],[3.5,-73]],'#a6eee0',1.2); ctx.globalAlpha=1;
  line(ctx,[[-2,-68],[2,-68]],'#526868',.9);
  oval(ctx,-7.5,-72,1.4,2.2,'#6b8585'); oval(ctx,7.5,-72,1.4,2.2,'#6b8585');
  line(ctx,[[5,-82],[5,-85]],'#b59c64',.8); oval(ctx,5,-86,1.4,1.4,'#bfe7d4');
  ctx.restore();
}

// W.A.T.T., the data center's technician wears a hi-vis vest and headlamp.
// Professor Jev carries his casebook and a brass pointer into the tiered hall.
export function drawProfessor(ctx,x,y) {
  ctx.save();ctx.translate(x,y);
  const gown='#17394a',brass='#e7b75f',steel='#b2cdd1',ink='#132534';
  oval(ctx,0,1,16,4,'#10191844');
  for(const side of [-1,1]) {
    rounded(ctx,side*6-3,-34,6,32,2,ink);
    rounded(ctx,side*7-5,-6,10,6,2,'#17232b');
    rounded(ctx,side*7-4,-6,8,1,1,brass);
  }
  polygon(ctx,[[-11,-57],[-5,-62],[5,-62],[11,-57],[15,-13],[-15,-13]],gown);
  for(const s of [-1,1]) {
    polygon(ctx,[[s*6,-61],[s*2,-54],[s*4,-16],[s*10,-16],[s*7,-55]],'#357b81');
    line(ctx,[[s*5,-60],[s*1,-54],[s*3,-16]],brass,1);
    line(ctx,[[s*10,-54],[s*16,-37]],gown,8);
    line(ctx,[[s*11,-41],[s*18,-44]],brass,1.8);
  }
  polygon(ctx,[[-4,-61],[4,-61],[0,-51]],'#fff2da');
  rounded(ctx,-20,-49,16,19,2,'#893638');
  rounded(ctx,-19,-48,14,3,1,'#f8eaca');
  ctx.textAlign='center';ctx.font='bold 9px Georgia';ctx.fillStyle=brass;ctx.fillText('§',-12,-35);
  oval(ctx,-18,-35,3,4,steel);
  line(ctx,[[12,-34],[34,-65]],brass,1.8);oval(ctx,34,-65,1.6,1.6,'#fff7b5');
  oval(ctx,16,-40,4,4,steel);
  rounded(ctx,-10,-79,20,18,4,steel);
  rounded(ctx,-9,-75,18,9,3,ink);
  for(const s of [-1,1]){
    ctx.strokeStyle=brass;ctx.lineWidth=1.25;ctx.beginPath();ctx.arc(s*4.5,-70.5,4.1,0,Math.PI*2);ctx.stroke();
    oval(ctx,s*4.5,-70.5,1.3,2,'#9cfff5');
  }
  line(ctx,[[-2,-64],[2,-64]],ink,1);
  rounded(ctx,-9,-82,18,6,1,gown);
  polygon(ctx,[[-15,-82],[0,-88],[15,-82],[0,-78]],ink);
  line(ctx,[[0,-83],[12,-81],[12,-72]],brass,1);
  rounded(ctx,10.6,-73,3,6,1,brass);
  ctx.restore();
}

export function drawRobotTech(ctx,x,y,t) {
  ctx.save(); ctx.translate(x,y);
  oval(ctx,0,2,15,5,'#10191840');
  for (const side of [-1,1]) {
    rounded(ctx,side*5-3,-36,6,32,2,'#232a36');
    line(ctx,[[side*5,-32],[side*5,-5]],'#5b6674',.7);
    rounded(ctx,side*5-4,-4,10,4,1.5,'#0f161f');
  }
  polygon(ctx,[[-11,-60],[11,-60],[9,-36],[11,-22],[3,-27],[0,-34],[-3,-27],[-11,-22],[-9,-36]],'#2a3340');
  // Hi-vis vest with two reflective bands.
  polygon(ctx,[[-9,-58],[9,-58],[8,-38],[-8,-38]],'#f2c230');
  for (const yy of [-52,-45]) { rounded(ctx,-8.5,yy,17,2.6,.6,'#e8e8e8'); rounded(ctx,-8.5,yy+.9,17,.8,.4,'#b9b9b9'); }
  rounded(ctx,-10,-41,20,4,1,'#111a26');
  // Cable coil on the belt.
  for (let k=0;k<3;k++) { ctx.strokeStyle='#e0c43a'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(8,-36+k*1.2,3.2,0,Math.PI*2); ctx.stroke(); }
  // Left arm hangs; right arm holds a tablet.
  line(ctx,[[-10,-56],[-14,-44],[-12,-32]],'#2d3545',5);
  oval(ctx,-12,-30,2.3,3.4,'#dfe3e8');
  line(ctx,[[10,-56],[15,-47],[8,-42]],'#2d3545',5);
  rounded(ctx,2,-50,10,13,1.2,'#0f2a3a'); rounded(ctx,3,-49,8,11,.8,'#06100c');
  for (let k=0;k<3;k++) { ctx.fillStyle='#5ad47a'; ctx.fillRect(4,-47+k*3,3+((Math.floor(t*2)+k)%3)*1.5,.9); }
  oval(ctx,7,-42,3,2.2,'#dfe3e8');
  rounded(ctx,-2,-66,4,7,1,'#8d9aa8');
  rounded(ctx,-7,-80,14,16,4,'#99a6b3');
  rounded(ctx,-5.7,-78.7,11.4,11.5,3,'#c3ccd3');
  rounded(ctx,-5,-75,10,4,1.5,'#1b2a3a');
  const glow=.65+Math.sin(t*1.3)*.15;
  ctx.globalAlpha=glow; line(ctx,[[-3.5,-73],[-1.5,-73]],'#9fd8ff',1.2); line(ctx,[[1.5,-73],[3.5,-73]],'#9fd8ff',1.2); ctx.globalAlpha=1;
  line(ctx,[[-2,-68],[2,-68]],'#52606c',.9);
  oval(ctx,-7.5,-72,1.4,2.2,'#6b7a85'); oval(ctx,7.5,-72,1.4,2.2,'#6b7a85');
  // Headlamp with a cone of light, and an antenna with a blue LED.
  rounded(ctx,-3,-82.5,6,3,1,'#2a3340'); oval(ctx,0,-81,1.6,1.2,'#fff8d6');
  ctx.globalAlpha=.22; polygon(ctx,[[-1.5,-80],[1.5,-80],[12,-62],[4,-62]],'#fff2b0'); ctx.globalAlpha=1;
  line(ctx,[[4,-80],[6,-90]],'#6b7a85',.8);
  ctx.globalAlpha=Math.sin(t*2.6)>.2?1:.25; oval(ctx,6.2,-91,1.5,1.5,'#7fb0ff'); ctx.globalAlpha=1;
  ctx.restore();
}

// S.T.E.N.O., the conference room's court reporter: the butler's chassis,
// seated low, with a headset, a REC light and both hands on a stenotype whose
// keys it works whenever anyone speaks. Drawn at the chair's ground point.
export function drawRobotReporter(ctx,x,y,t) {
  ctx.save(); ctx.translate(x,y+6);
  oval(ctx,0,-2,15,5,'#10191840');
  // Short seated legs, knees forward.
  for (const side of [-1,1]) {
    rounded(ctx,side*5-3,-26,6,14,2,'#20282e');
    rounded(ctx,side*5-3.5,-13,7,4,1.5,'#111b23');
  }
  polygon(ctx,[[-10,-58],[10,-58],[9,-38],[11,-24],[3,-28],[0,-34],[-3,-28],[-11,-24],[-9,-38]],'#18232a');
  polygon(ctx,[[-4,-60],[4,-60],[5,-40],[-5,-40]],'#eee9da');
  polygon(ctx,[[-5,-60],[-9,-55],[-4,-47],[0,-40],[-2,-54]],'#3c464c');
  polygon(ctx,[[5,-60],[9,-55],[4,-47],[0,-40],[2,-54]],'#303b43');
  rounded(ctx,-2.2,-50,4.4,6,1,'#7a1f2e');
  // Stenotype on a short tripod in front; the paper tape curls up behind it.
  line(ctx,[[-9,-14],[-6,-33]],'#5a6368',1.4); line(ctx,[[1,-14],[-3,-33]],'#5a6368',1.4); line(ctx,[[-13,-16],[-5,-33]],'#5a6368',1.4);
  rounded(ctx,-13,-41,16,8,2,'#20272c'); rounded(ctx,-12,-40,14,3,1,'#2f3a40');
  for (let k=0;k<6;k++) { const press=((Math.floor(t*9)+k*2)%5)===0; rounded(ctx,-11.5+k*2.3,press?-36.2:-36.8,1.7,1.6,.4,press?'#c9d6cf':'#8f9ea0'); }
  rounded(ctx,-8,-46,6,6,1,'#e6e2d8'); line(ctx,[[-5,-46],[-4,-52],[-7,-55]],'#d8d3c6',1.4);
  // Arms down to the keys; the hands rise and fall with the typing.
  const tap=Math.sin(t*18)*.8;
  line(ctx,[[-9,-56],[-13,-47],[-9,-42+tap]],'#293841',5); oval(ctx,-8,-41+tap,2.6,2,'#f5f0dd');
  line(ctx,[[9,-56],[11,-47],[0,-42-tap]],'#293841',5); oval(ctx,0,-41-tap,2.6,2,'#f5f0dd');
  // Head with the faceplate, a headset arc and a blinking REC light.
  rounded(ctx,-2,-66,4,7,1,'#9eafaf');
  rounded(ctx,-7,-80,14,16,4,'#9eafb0');
  rounded(ctx,-5.7,-78.7,11.4,11.5,3,'#c9d5cd');
  rounded(ctx,-5,-75,10,4,1.5,'#223f45');
  const glow=.65+Math.sin(t*1.3)*.15;
  ctx.globalAlpha=glow; line(ctx,[[-3.5,-73],[-1.5,-73]],'#a6eee0',1.2); line(ctx,[[1.5,-73],[3.5,-73]],'#a6eee0',1.2); ctx.globalAlpha=1;
  line(ctx,[[-2,-68],[2,-68]],'#526868',.9);
  ctx.strokeStyle='#39474d'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(0,-74,8.5,Math.PI*1.05,Math.PI*1.95); ctx.stroke();
  rounded(ctx,-9.5,-76,3,5,1,'#39474d'); rounded(ctx,6.5,-76,3,5,1,'#39474d');
  line(ctx,[[7.5,-71],[7,-66],[3,-65]],'#39474d',.9); oval(ctx,3,-65,1.1,.9,'#5b6b70');
  ctx.globalAlpha=Math.sin(t*2.4)>0?1:.2; oval(ctx,-8.5,-78.5,1.3,1.3,'#ff5a4a'); ctx.globalAlpha=1;
  ctx.restore();
}

// Flo, the The Judicial Dome barber: the butler's chassis in a cream finish with a
// red-and-white striped apron, a barber-pole badge on the bib, a comb in one
// hand and a pair of scissors in the other that snip as `t` runs.
export function drawRobotBarber(ctx,x,y,t) {
  ctx.save(); ctx.translate(x,y);
  oval(ctx,0,2,15,5,'#10191840');
  for (const side of [-1,1]) {
    rounded(ctx,side*4-2.5,-36,5,32,2,'#ddd6c2');
    line(ctx,[[side*4,-32],[side*4,-5]],'#b5ac95',.7);
    rounded(ctx,side*4-3,-4,9,4,1.5,'#4a3b31');
  }
  polygon(ctx,[[-10,-58],[10,-58],[8,-36],[10,-22],[3,-27],[0,-34],[-3,-27],[-10,-22],[-8,-36]],'#ece6d3');
  polygon(ctx,[[-5,-58],[-9,-55],[-4,-47],[0,-40],[-2,-54]],'#dcd4bd');
  polygon(ctx,[[5,-58],[9,-55],[4,-47],[0,-40],[2,-54]],'#d3cbb3');
  // Red bow tie at the collar, then the apron: a white bib with red stripes,
  // a neck strap and a tie at the hip.
  polygon(ctx,[[-.8,-58.6],[-3.2,-60],[-3.2,-57.2]],'#c8333a'); polygon(ctx,[[.8,-58.6],[3.2,-60],[3.2,-57.2]],'#c8333a');
  rounded(ctx,-.8,-59.3,1.6,1.5,.4,'#9e2730');
  const apron=[[-6,-53],[6,-53],[8,-38],[9,-29],[-9,-29],[-8,-38]];
  polygon(ctx,apron,'#f7f3ea');
  ctx.save(); ctx.beginPath(); apron.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py)); ctx.closePath(); ctx.clip();
  for (let sx=-7.5;sx<=7.5;sx+=3) line(ctx,[[sx,-54],[sx*1.15,-28]],'#c8333a',1.3);
  ctx.restore();
  line(ctx,[[-5,-53],[-2,-56.2],[2,-56.2],[5,-53]],'#c8333a',.9);
  line(ctx,[[8.4,-37.5],[12,-35.5],[11,-32.5]],'#c8333a',.9);
  // Barber-pole badge pinned to the bib: brass caps over a striped cylinder.
  ctx.save(); ctx.beginPath(); ctx.roundRect(-5.6,-51.6,2.2,5.6,.8); ctx.clip();
  ctx.fillStyle='#f4f4f4'; ctx.fillRect(-6,-52,3,6.4);
  for (let k=0;k<5;k++) line(ctx,[[-6.4,-51.2+k*1.5],[-3.2,-52.6+k*1.5]],k%2?'#2b4d9b':'#c8333a',.7);
  ctx.restore();
  rounded(ctx,-5.9,-52.2,2.8,.9,.3,'#c9a44a'); rounded(ctx,-5.9,-46.3,2.8,.9,.3,'#c9a44a');
  // Left arm hangs with a comb; the right is raised with the scissors.
  line(ctx,[[-9,-56],[-13,-45],[-12,-34]],'#d4ccb4',5);
  oval(ctx,-12,-32,2.3,3.4,'#f5f0dd');
  rounded(ctx,-18.5,-33.4,9,2,.6,'#2d3038');
  for (let k=0;k<8;k++) line(ctx,[[-18+k*1.1,-31.4],[-18+k*1.1,-29.4]],'#2d3038',.6);
  line(ctx,[[9,-56],[15,-49],[14,-60]],'#d4ccb4',5);
  oval(ctx,14,-61,2.6,2.6,'#f5f0dd');
  const open=.22+Math.abs(Math.sin(t*5))*.32;
  ctx.save(); ctx.translate(14,-64);
  for (const s of [-1,1]) {
    ctx.save(); ctx.rotate(s*open);
    line(ctx,[[0,0],[0,-9]],'#d9dee2',1.6); line(ctx,[[0,-1],[0,-8.5]],'#f6f8f9',.5);
    ctx.strokeStyle='#3a4047'; ctx.lineWidth=1; ctx.beginPath(); ctx.ellipse(0,3.6,1.5,2.2,0,0,Math.PI*2); ctx.stroke();
    ctx.restore();
  }
  oval(ctx,0,0,.9,.9,'#b59c64');
  ctx.restore();
  // Head: cream shell, a rounder visor with two round eyes, a smile and blush.
  rounded(ctx,-2,-66,4,7,1,'#c9c1a8');
  rounded(ctx,-7,-80,14,16,4,'#d8d1ba');
  rounded(ctx,-5.7,-78.7,11.4,11.5,3,'#f1ecdd');
  rounded(ctx,-5,-75.6,10,5,2.2,'#223f45');
  const glow=.75+Math.sin(t*1.3)*.15;
  ctx.globalAlpha=glow; oval(ctx,-2.4,-73.1,1.3,1.3,'#a6eee0'); oval(ctx,2.4,-73.1,1.3,1.3,'#a6eee0'); ctx.globalAlpha=1;
  oval(ctx,-2.8,-73.5,.4,.4,'#ffffff'); oval(ctx,2,-73.5,.4,.4,'#ffffff');
  oval(ctx,-4.2,-69.6,1,.6,'#efb7ab'); oval(ctx,4.2,-69.6,1,.6,'#efb7ab');
  ctx.strokeStyle='#526868'; ctx.lineWidth=.9; ctx.lineCap='round'; ctx.beginPath(); ctx.arc(0,-70.2,2,Math.PI*.18,Math.PI*.82); ctx.stroke();
  oval(ctx,-7.5,-72,1.4,2.2,'#b9b09a'); oval(ctx,7.5,-72,1.4,2.2,'#b9b09a');
  line(ctx,[[5,-82],[5,-85]],'#b59c64',.8); oval(ctx,5,-86,1.4,1.4,'#e0575c');
  ctx.restore();
}


// A tall padded judicial chair, seen from the front. The caller draws the bench over it.
export function drawJudgeChair(ctx,x,y) {
  ctx.save();ctx.translate(x,y);
  rounded(ctx,-17,-91,34,66,5,'#5c3a2b');
  rounded(ctx,-13,-87,26,51,5,'#31483f');
  for (const xx of [-9,0,9]) for (const yy of [-80,-68,-56]) oval(ctx,xx,yy,.85,.85,'#a39668');
  line(ctx,[[-18,-49],[-18,-27]],'#8f724c',3);line(ctx,[[18,-49],[18,-27]],'#8f724c',3);
  ctx.restore();
}

// Lithy-Um carries a lidded espresso, even on the sprint to the filing desk.
export function drawLithium(ctx,x,y,t,facing=1,running=false) {
  ctx.save();
  ctx.translate(x,y);
  oval(ctx,0,0,17,4,'#241f3452');
  const step = running ? Math.sin(t*24) : 0;
  for (const side of [-1,1]) {
    const foot = side*(7+step*7), lift = Math.max(0,step*side*6);
    line(ctx,[[side*6,-14],[foot,-4-lift]],'#7e989e',5);
    rounded(ctx,foot-5,-6-lift,11,6,2,'#1c3441');
    rounded(ctx,foot-4,-6-lift,9,2,1,'#ffd358');
  }
  ctx.translate(Math.sin(t*28)*.8,-Math.abs(step)*3);
  ctx.rotate(facing*(running ? .12 : .02));
  const ink='#132b36',gold='#ffbb41';
  line(ctx,[[-11,-40],[-23,-30],[-26,-43]],ink,4);
  polygon(ctx,[[-33,-48],[-20,-48],[-22,-35],[-31,-35]],'#fff3d2');
  rounded(ctx,-34,-50,15,4,1,ink);
  oval(ctx,-26,-42,2,3,'#a35530');
  line(ctx,[[11,-39],[22,-33],[23,-24]],ink,4);
  rounded(ctx,15,-28,16,13,2,'#d48c45');
  rounded(ctx,21,-28,4,13,1,'#ffe2a4');
  rounded(ctx,-15,-70,30,60,7,ink);
  rounded(ctx,-14,-71,28,20,5,gold);
  oval(ctx,0,-69,14,4,'#ffe691');
  rounded(ctx,-6,-77,12,8,2,'#83999f');
  oval(ctx,0,-76,6,2,'#edf9ef');
  rounded(ctx,-12,-66,3,51,1,'#fcfff02a');
  rounded(ctx,-13,-55,26,13,4,'#42616a');
  for (const dx of [-6,6]) {
    oval(ctx,dx,-49,4.6,5,'#edfffc');
    oval(ctx,dx+facing,-49,2,3,ink);
  }
  line(ctx,[[-5,-39],[-2,-37],[1,-39],[5,-37]],gold,1.4);
  ctx.textAlign='center';ctx.font='bold 10px sans-serif';ctx.fillStyle=gold;
  ctx.fillText('+',0,-57);ctx.fillText('AA',0,-26);
  ctx.font='bold 8px monospace';ctx.fillStyle='#ff8864';ctx.fillText('5:00',0,-16);
  ctx.restore();
}

// Two banks of six independently striking keys, under a crown of copper wire.
export function drawCopperfield(ctx,x,y,t) {
  ctx.save();ctx.translate(x,y);
  const ink='#26333c', copper='#dd743c', brass='#ffc580', enamel='#368786';
  for (const s of [-1,1]) {
    line(ctx,[[s*6,-27],[s*10,-16],[s*8,-5]],ink,6);
    rounded(ctx,s*8-6,-8,13,7,3,'#32464a');
    line(ctx,[[s*9,-48],[s*22,-41],[s*14,-34]],copper,6);
    oval(ctx,s*21,-41,4,4,brass);
  }
  rounded(ctx,-14,-52,28,29,6,ink);rounded(ctx,-12,-51,24,26,5,enamel);
  for(let i=0;i<10;i++){
    const dx=Math.cos(i*.83)*14,dy=-73+Math.sin(i*1.8)*6;
    line(ctx,[[dx,-64],[dx/2,-79],[dx,dy]],copper,2);
    ctx.strokeStyle=i%2?'#ff9c48':'#bf522b';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.ellipse(dx,dy,5,7,i*.91,0,Math.PI*2);ctx.stroke();
  }
  rounded(ctx,-14,-70,28,22,6,copper);rounded(ctx,-12,-67,24,16,5,ink);
  for(const s of [-1,1]){
    oval(ctx,s*6,-60,5.5,5.5,brass);oval(ctx,s*6,-60,4.4,4.4,ink);
    oval(ctx,s*6,-59,1.8,2.6,'#94fff3');
  }
  rounded(ctx,-7,-48,14,11,1,'#fff1ca');
  for(let j=0;j<3;j++)rounded(ctx,-5,-46+j*3,9,1,.3,ink);
  rounded(ctx,-22,-33,44,14,3,ink);rounded(ctx,-21,-23,42,3,1,enamel);
  for(const s of [-1,1]) for(let i=0;i<6;i++){
    const dx=s*(2+i*3.25),hit=Math.sin(t*18+s*i*2.2)>0;
    const tip=hit?-25:-29;
    line(ctx,[[s*14,-37],[dx,tip]],i%2?brass:copper,1.8);
    rounded(ctx,dx-1.3,tip-1,2.6,3,.6,hit?'#fff9ce':'#dbc7ad');
  }
  ctx.restore();
}

// Apartment pets. `pet` is { kind: 'cat' | 'dog', name }. Drawn at the
// actor's ground point; `facing` flips the sprite and `walking` adds a bob.
export function drawPet(ctx,x,y,t,pet,facing=1,walking=false) {
  ctx.save(); ctx.translate(x,y);
  oval(ctx,0,2,11,3.5,'#10191840');
  ctx.scale(facing<0?-1:1,1);
  ctx.translate(0,walking?Math.sin(t*10)*.8:0);
  const swing=walking?Math.sin(t*10)*2:0;
  if (pet?.kind==='dog') {
    const coat='#8b6b4a', dark='#6d5238', light='#a98a66';
    for (const [lx,s] of [[-6,1],[-2,-1],[3,1],[7,-1]]) rounded(ctx,lx-1.2+s*swing*.5,-6,2.6,6.5,1,dark);
    const wag=walking?0:Math.sin(t*12)*6;
    line(ctx,[[-10,-11],[-14,-16+wag]],coat,2.2);
    oval(ctx,0,-9,11,5.5,coat);
    oval(ctx,2,-7.5,7,3.2,light);
    oval(ctx,10,-14,5,4.5,coat);
    oval(ctx,14,-13,3,2,light);
    oval(ctx,16.5,-13.5,1.1,.9,'#1d1a1a');
    oval(ctx,8,-18,2.2,3.4,dark);
    oval(ctx,11.5,-15.5,.75,.75,'#1d1a1a');
    rounded(ctx,5,-11,5,1.8,.8,'#b4322e');
    oval(ctx,8,-8.8,1,1,'#cba64b');
  } else {
    const coat='#c9a26a', stripe='#a9834f';
    for (const [lx,s] of [[-5,1],[-2,-1],[2,1],[5,-1]]) rounded(ctx,lx-1+s*swing*.4,-5,2.2,5.5,1,coat);
    const sway=Math.sin(t*2)*3;
    line(ctx,[[-8,-9],[-13,-14+sway],[-11,-20+sway]],coat,1.8);
    oval(ctx,0,-7.5,9,4.5,coat);
    for (const sx of [-5,-1,3]) line(ctx,[[sx,-11],[sx+1,-6]],stripe,1.1);
    oval(ctx,8,-12,4.5,4,coat);
    polygon(ctx,[[5,-14],[6,-19],[8.5,-15]],coat); polygon(ctx,[[9,-15],[11,-19],[12,-14]],coat);
    polygon(ctx,[[5.6,-14.6],[6.3,-17.6],[7.8,-15]],'#e4b9b0'); polygon(ctx,[[9.5,-15],[10.8,-17.6],[11.5,-14.6]],'#e4b9b0');
    oval(ctx,7,-12.5,.7,.9,'#2a5a3a'); oval(ctx,10,-12.5,.7,.9,'#2a5a3a');
    oval(ctx,11.8,-10.8,.7,.5,'#d58a8a');
    for (const s of [-1,1]) line(ctx,[[12,-10.5],[15,-11.5+s]],'#e8dcc3',.5);
  }
  if (pet?.attire === 'suit' || pet?.attire === 'wig') {
    ctx.translate(pet.kind === 'dog' ? 1 : 0, pet.kind === 'dog' ? -2 : 0);
    rounded(ctx,-7,-12,13,9,3,'#182944');
    polygon(ctx,[[2,-11],[8,-10],[6,-3]],'#fff4db');
    polygon(ctx,[[-3,-11],[1,-8],[-1,-7],[5,-4],[1,-11]],'#455576');
    polygon(ctx,[[5,-10],[7,-10],[8,-5],[7,-4]],'#c63339');
    oval(ctx,1,-5,.7,.7,'#ffd27a');
    if (pet.attire === 'wig') {
      oval(ctx,8,-16,5.8,2.8,'#d8d3c2');
      for (const [u,v] of [[4,-16],[7,-17],[10,-17],[12,-16],[4,-14],[4,-12]]) {
        oval(ctx,u,v,1.9,1.6,'#d2ccb9'); oval(ctx,u,v-.4,1.6,1.15,'#fff9e8');
      }
    }
  }
  ctx.restore();
}
