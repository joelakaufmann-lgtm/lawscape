// Original character art: scripted personalities, with no live AI service.
function line(ctx, points, color, width=1) {
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round'; ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
}
function rounded(ctx,x,y,w,h,r,color) { ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill(); }
function oval(ctx,x,y,rx,ry,color) { ctx.fillStyle=color; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); }
function polygon(ctx,points,color) { ctx.fillStyle=color; ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill(); }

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
  oval(ctx,25,-46,12,3,'#8faaa9');
  line(ctx,[[14,-47],[35,-47]],'#e0e4cd',1.2);
  if (tray==='dinner') {
    oval(ctx,25,-48,10,2.4,'#f8e9d1');oval(ctx,23,-50,6.2,2.5,'#864a30');
    oval(ctx,29,-50.5,1.8,1.3,'#d8b071');oval(ctx,31,-49.2,2,1,'#7c995f');
  } else if (tray==='menu') {
    polygon(ctx,[[18,-48],[27,-51],[32,-49],[23,-46]],'#90413a');
    line(ctx,[[21,-48.5],[26,-50]],'#dfbf85',.7);
  } else {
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

// The Tudor's robot security guard: the butler's chassis in a navy uniform,
// with a peaked cap, a brass badge and a torch that sweeps the floor.
export function drawRobotGuard(ctx,x,y,t) {
  ctx.save(); ctx.translate(x,y);
  oval(ctx,0,2,15,5,'#10191840');
  for (const side of [-1,1]) {
    rounded(ctx,side*5-3,-36,6,32,2,'#1b2436');
    line(ctx,[[side*5,-32],[side*5,-5]],'#4b5a74',.7);
    rounded(ctx,side*5-4,-4,10,4,1.5,'#0f161f');
  }
  polygon(ctx,[[-11,-60],[11,-60],[9,-36],[11,-22],[3,-27],[0,-34],[-3,-27],[-11,-22],[-9,-36]],'#1f2d44');
  rounded(ctx,-10,-41,20,4,1,'#111a26'); rounded(ctx,-1.5,-41,3,4,.6,'#c9a44a');
  for (let yy=-56;yy<-43;yy+=4.5) oval(ctx,0,yy,.8,.8,'#c9a44a');
  polygon(ctx,[[-7.5,-56],[-3.5,-56],[-3,-52],[-5.5,-49.5],[-8,-52]],'#d9b656');
  rounded(ctx,-12,-61,6,2.5,1,'#c9a44a'); rounded(ctx,6,-61,6,2.5,1,'#c9a44a');
  // Left arm holds the torch; its beam swings slowly across the floor.
  line(ctx,[[-10,-56],[-14,-44],[-13,-32]],'#273246',5);
  oval(ctx,-13,-30,2.3,3.4,'#dfe3e8');
  rounded(ctx,-16,-31,5,9,1.5,'#2b3340'); rounded(ctx,-17,-23,7,3,1,'#3a4454');
  const sweep=Math.sin(t*.8)*5;
  ctx.globalAlpha=.32+Math.sin(t*2.2)*.06;
  polygon(ctx,[[-17,-20],[-10,-20],[-5+sweep,-1],[-25+sweep,-1]],'#fff2b0');
  ctx.globalAlpha=1;
  // Right arm across the chest, the hand resting on the belt.
  line(ctx,[[10,-56],[15,-46],[6,-40]],'#273246',5);
  oval(ctx,5,-40,3,2.2,'#dfe3e8');
  rounded(ctx,-2,-66,4,7,1,'#8d9aa8');
  rounded(ctx,-7,-80,14,16,4,'#99a6b3');
  rounded(ctx,-5.7,-78.7,11.4,11.5,3,'#c3ccd3');
  rounded(ctx,-5,-75,10,4,1.5,'#1b2a3a');
  const glow=.65+Math.sin(t*1.3)*.15;
  ctx.globalAlpha=glow; line(ctx,[[-3.5,-73],[-1.5,-73]],'#9fd8ff',1.2); line(ctx,[[1.5,-73],[3.5,-73]],'#9fd8ff',1.2); ctx.globalAlpha=1;
  line(ctx,[[-2,-68],[2,-68]],'#52606c',.9);
  oval(ctx,-7.5,-72,1.4,2.2,'#6b7a85'); oval(ctx,7.5,-72,1.4,2.2,'#6b7a85');
  // Peaked cap with a badge and a slow amber beacon.
  rounded(ctx,-8,-86,16,7,2,'#15213a');
  polygon(ctx,[[-9,-80],[9,-80],[11,-77.5],[-11,-77.5]],'#0f1830');
  oval(ctx,0,-83,1.8,1.8,'#d9b656');
  line(ctx,[[0,-86],[0,-88.5]],'#6b7a85',.8);
  ctx.globalAlpha=Math.sin(t*1.1)>.7?1:.25; oval(ctx,0,-89.5,1.6,1.6,'#ffb347'); ctx.globalAlpha=1;
  ctx.restore();
}

// W.A.T.T., the data center's facilities technician: the guard's chassis in a
// hi-vis vest, with a headlamp, an antenna and a tablet instead of a torch.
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

// Flo, the Juris Avenue barber: the butler's chassis in a cream finish with a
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

// Q.U.B.I.T., the startup office's concierge: the butler's chassis in matte
// black with green light strips down the arms, a visor whose dots scroll with
// `t`, and a tablet showing a tiny spinning globe.
export function drawRobotConcierge(ctx,x,y,t) {
  const green='#00ff41';
  ctx.save(); ctx.translate(x,y);
  oval(ctx,0,2,15,5,'#10191840');
  for (const side of [-1,1]) {
    rounded(ctx,side*4-2.5,-36,5,32,2,'#15181c');
    line(ctx,[[side*4,-32],[side*4,-5]],'#2c3238',.7);
    rounded(ctx,side*4-3,-4,9,4,1.5,'#0a0d10');
  }
  polygon(ctx,[[-10,-58],[10,-58],[8,-36],[10,-22],[3,-27],[0,-34],[-3,-27],[-10,-22],[-8,-36]],'#1b1f24');
  polygon(ctx,[[-5,-60],[-9,-55],[-4,-47],[0,-38],[-2,-54]],'#22272d');
  polygon(ctx,[[5,-60],[9,-55],[4,-47],[0,-38],[2,-54]],'#1f242a');
  // A pulsing centre seam and a 3x3 dot badge on the chest.
  ctx.globalAlpha=.55+Math.sin(t*2)*.25; line(ctx,[[0,-57],[0,-40]],green,.6); ctx.globalAlpha=1;
  for (let r=0;r<3;r++) for (let c=0;c<3;c++) { const on=((r*3+c+Math.floor(t*3))%4)!==0; ctx.globalAlpha=on?.9:.25; oval(ctx,-6+c*1.4,-54+r*1.4,.45,.45,green); }
  ctx.globalAlpha=1;
  // Left arm hangs; the right holds the tablet. Each carries a light strip.
  line(ctx,[[-9,-56],[-13,-44],[-11,-32]],'#1d2227',5);
  ctx.globalAlpha=.8; line(ctx,[[-9.5,-55],[-13.3,-44],[-11.5,-33]],green,.7); ctx.globalAlpha=1;
  oval(ctx,-11,-30,2.3,3.4,'#2a3036');
  line(ctx,[[9,-56],[15,-47],[8,-42]],'#1d2227',5);
  ctx.globalAlpha=.8; line(ctx,[[9.5,-55],[15.3,-47],[8.5,-42.5]],green,.7); ctx.globalAlpha=1;
  rounded(ctx,2,-50,10,13,1.2,'#0d1114'); rounded(ctx,3,-49,8,11,.8,'#03140a');
  ctx.strokeStyle=green; ctx.lineWidth=.6; ctx.lineCap='round';
  ctx.beginPath(); ctx.arc(7,-45,2.6,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(7,-45,Math.max(.3,Math.abs(Math.cos(t*.9))*2.3),2.6,0,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(7,-45,2.6,.9,0,0,Math.PI); ctx.stroke();
  oval(ctx,7,-40.5,3,2.2,'#2a3036');
  // Head: black shell, a green visor band with a dot pattern that scrolls.
  rounded(ctx,-2,-66,4,7,1,'#23282e');
  rounded(ctx,-7,-80,14,16,4,'#101316');
  rounded(ctx,-5.7,-78.7,11.4,11.5,3,'#1c2126');
  rounded(ctx,-5,-75.5,10,4.4,1.5,'#04150a');
  const scroll=Math.floor(t*6);
  for (let k=0;k<7;k++) { const lit=(((k-scroll)%7)+7)%7<3; ctx.globalAlpha=lit?1:.18; oval(ctx,-4.2+k*1.4,-73.3,.5,.5,green); }
  ctx.globalAlpha=.35; line(ctx,[[-5,-71.1],[5,-71.1]],green,.5); ctx.globalAlpha=1;
  line(ctx,[[-2,-68],[2,-68]],'#3a4249',.9);
  oval(ctx,-7.5,-72,1.4,2.2,'#2a3036'); oval(ctx,7.5,-72,1.4,2.2,'#2a3036');
  line(ctx,[[5,-82],[5,-85]],'#3a4249',.8);
  ctx.globalAlpha=Math.sin(t*3)>0?1:.3; oval(ctx,5,-86,1.4,1.4,green); ctx.globalAlpha=1;
  ctx.restore();
}

// A tall padded judicial chair, seen from the front. The justices' bench is
// drawn in front of it by the caller; `drawSleepingJudge` seats the robot in one.
export function drawJudgeChair(ctx,x,y) {
  ctx.save();ctx.translate(x,y);
  rounded(ctx,-17,-91,34,66,5,'#5c3a2b');
  rounded(ctx,-13,-87,26,51,5,'#31483f');
  for (const xx of [-9,0,9]) for (const yy of [-80,-68,-56]) oval(ctx,xx,yy,.85,.85,'#a39668');
  line(ctx,[[-18,-49],[-18,-27]],'#8f724c',3);line(ctx,[[18,-49],[18,-27]],'#8f724c',3);
  ctx.restore();
}

// `awake` is true only in the online firm when the Worker has an Anthropic
// key: the eyes light up, the sway settles and the snores stop.
export function drawSleepingJudge(ctx,x,y,t,awake=false) {
  drawJudgeChair(ctx,x,y);
  ctx.save();ctx.translate(x,y);
  polygon(ctx,[[-6,-69],[-14,-63],[-17,-32],[17,-32],[14,-63],[6,-69]],'#19212c');
  for (const xx of [-10,-5,5,10]) line(ctx,[[xx,-58],[xx*1.2,-33]],'#3b4350',1.4);
  polygon(ctx,[[-5,-68],[5,-68],[2,-56],[-2,-56]],'#ece6d5');
  ctx.save();ctx.translate(1,-70);ctx.rotate(awake?Math.sin(t*.6)*.01:.18+Math.sin(t*.9)*.025);
  rounded(ctx,-8,-18,16,18,4,'#9fb1b7');rounded(ctx,-6,-16,12,12,3,'#c5cfce');
  if (awake) {
    // Lit eyes on an attentive faceplate, the standby light now green.
    rounded(ctx,-6,-13,12,6,2,'#1d3a40');
    oval(ctx,-3,-10,1.6,1.3,'#a6eee0');oval(ctx,3,-10,1.6,1.3,'#a6eee0');
    line(ctx,[[-2,-4],[2,-4]],'#8fb0ad',.8);
  } else {
    // Closed eyelids on a dim robot faceplate.
    rounded(ctx,-6,-13,12,6,2,'#34505a');
    line(ctx,[[-4,-10],[-1.5,-9.4]],'#a5c7c4',.8);line(ctx,[[1.5,-9.4],[4,-10]],'#a5c7c4',.8);
    line(ctx,[[-2,-4],[2,-4]],'#637978',.8);
  }
  ctx.restore();
  oval(ctx,-11,-38,3,2,'#bcc9c6');oval(ctx,11,-38,3,2,'#bcc9c6');
  oval(ctx,0,-45,1.4,1.4,awake?'#7be3a2':'#b7a65a');
  if (!awake) {
    ctx.fillStyle='#bbcdcc';ctx.font='italic 11px Georgia';ctx.textAlign='center';
    ctx.fillText('z',23,-91-Math.sin(t)*2);ctx.fillText('Z',31,-101-Math.sin(t)*2);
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
  ctx.restore();
}
