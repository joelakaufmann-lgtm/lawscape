import { ZEN, ZEN_PATTERNS, ACROSS, DOWN, FALLING, RISING, newGarden, zenPattern, isStone, rake, brush, directionFromDrag, targetAt, zenScore, zenSettled } from '../zengarden.js';

const cell=40, rim=19, width=ZEN.cols*cell, height=ZEN.rows*cell;
const W=width+rim*2,H=height+rim*2;
const angle = { [ACROSS]:0, [DOWN]:Math.PI/2, [FALLING]:Math.PI/4, [RISING]:-Math.PI/4 };

// Make a stable, fine-grained bed once per tray. Repainting individual grains
// on pointermove makes the sand shimmer underneath the tool.
function tray(dpr) {
  const base=document.createElement('canvas');
  base.width=W*dpr;base.height=H*dpr;
  const c=base.getContext('2d');
  c.scale(dpr,dpr);
  let seed=182;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const wood=c.createLinearGradient(0,0,W,H);
  for (const [at,color] of [[0,'#522e1a'],[.34,'#97522b'],[.56,'#5b2c17'],[1,'#381c10']]) wood.addColorStop(at,color);
  c.fillStyle=wood;c.fillRect(0,0,W,H);
  for(let i=0;i<360;i++){
    const y=rand()*H;
    c.strokeStyle=i%2?'#ffc98320':'#230e0940';
    c.lineWidth=.5+rand()*1.6;
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(180,y+6,270,y-6,W,y+rand()*4);c.stroke();
  }
  for(const d of [2,5,14,16]){
    c.strokeStyle=d===5||d===14?'#dfb375':'#2a170d';
    c.strokeRect(d,d,W-2*d,H-2*d);
  }
  for(const x of [10,W-10]) for (const y of [10,H-10]) {
    c.fillStyle='#ebc27e';c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();
    c.strokeStyle='#684323';c.beginPath();c.moveTo(x-1,y+1);c.lineTo(x+1,y-1);c.stroke();
  }
  const light=c.createLinearGradient(rim,rim,width,height);
  for (const [at,color] of [[0,'#ceb490'],[.21,'#f7e5c1'],[.7,'#e6d0a7'],[1,'#cbb089']]) light.addColorStop(at,color);
  c.translate(rim,rim);
  c.fillStyle=light;c.fillRect(0,0,width,height);
  for(let i=0;i<94000;i++){
    c.fillStyle=i%3?'#6e481c23':'#fffdf2c4';
    c.fillRect(rand()*width,rand()*height,.45+rand(),.38+rand()*.7);
  }
  c.beginPath();c.rect(0,0,width,height);c.clip();
  c.lineWidth=5;c.strokeStyle='#2e180f';
  c.shadowColor='#1e100cbb';c.shadowBlur=13*dpr;c.shadowOffsetX=5*dpr;c.shadowOffsetY=7*dpr;
  c.strokeRect(-2,-2,width+4,height+4);
  return base;
}

function furrows(c,x,y,direction,guide) {
  c.save();
  c.beginPath();c.rect(x,y,cell,cell);c.clip();
  c.translate(x+cell/2,y+cell/2);
  c.rotate(angle[direction]);
  const diagonal=direction===RISING || direction===FALLING;
  const interval=diagonal ? cell/Math.SQRT2/4 : cell/5;
  c.globalAlpha=guide ? .16 : .87;
  for (let i=-4;i<=4;i++) {
    const offset=i*interval;
    const light=c.createLinearGradient(0,offset-3,0,offset+3);
    light.addColorStop(0,'#91653300');
    light.addColorStop(.37,guide?'#254b42':'#876138c4');
    light.addColorStop(.64,'#fff4d6');
    light.addColorStop(1,'#fff4d600');
    c.fillStyle=light;c.fillRect(-cell,offset-3,2*cell,6);
  }
  c.restore();
}

export function mountZenGarden(body,{onSettled,onRake,onClose}) {
  let garden=newGarden(), guide=true, celebrated=false, tool='rake', pointer=null, last=null, smoothed=false;
  body.innerHTML=`
    <div class="zen-head"><div><h4 id="zen-name"></h4><p id="zen-hint"></p></div><div class="zen-score"><b id="zen-score"></b><span>settled</span></div></div>
    <div class="zen-select"><button type="button" id="zen-rake">Rake</button><button type="button" id="zen-brush">Soft brush</button><label><input id="zen-guide" type="checkbox" checked> Pattern guide</label></div>
    <canvas id="zen-canvas" aria-label="Zen garden. Drag to comb the sand or brush out individual strokes."></canvas>
    <div class="zen-tools"><button id="zen-smooth" type="button">Smooth all</button><button id="zen-next" type="button">Next pattern</button><button id="zen-done" type="button">Step away</button></div>
    <p class="zen-note" id="zen-note" role="status" aria-live="polite"></p>`;
  const $=id=>body.querySelector('#zen-'+id);
  const canvas=$('canvas'), c=canvas.getContext('2d');
  const dpr=Math.min(3,Math.max(window.devicePixelRatio||1,2));
  canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.aspectRatio=W+'/'+H;
  const base=tray(dpr);
  const kit=new Image();
  kit.onload=()=>{if(canvas.isConnected){canvas.classList.add('ready'); draw();}};
  kit.src='assets/mars/zenkit.webp';

  function sprite(index,x,y,size) {
    const w=kit.width/2,h=kit.height/2;
    c.drawImage(kit,(index%2)*w+2,(index>>1)*h+2,w-4,h-4,x,y,size,size);
  }
  function draw() {
    c.setTransform(1,0,0,1,0,0);c.drawImage(base,0,0);
    c.setTransform(dpr,0,0,dpr,rim*dpr,rim*dpr);
    for(let y=0;y<garden.rows;y++) for(let x=0;x<garden.cols;x++) {
      if (isStone(garden,x,y)) continue;
      const have=garden.cells[y*garden.cols+x];
      if (have || guide) furrows(c,x*cell,y*cell,have || targetAt(garden,x,y),!have);
    }
    garden.stones.forEach(({x,y},i)=>{
      c.save();c.translate((x+.5)*cell,(y+.5)*cell);c.rotate(i*.4);
      c.shadowColor='#271a0dc7';c.shadowBlur=5*dpr;c.shadowOffsetX=3*dpr;c.shadowOffsetY=5*dpr;
      if (kit.naturalWidth) sprite(2+i%2,-22,-22,44);
      else { c.fillStyle='#645a4d';c.beginPath();c.ellipse(0,0,19,15,.3,0,Math.PI*2);c.fill(); }
      c.restore();
    });
    if (pointer && kit.naturalWidth) {
      c.save();c.translate(pointer.px,pointer.py);
      c.rotate(tool==='brush' ? .54 : .34);
      c.shadowColor='#321d0e88';c.shadowBlur=(last?3:7)*dpr;c.shadowOffsetX=3*dpr;c.shadowOffsetY=(last?3:7)*dpr;
      sprite(tool==='brush'?1:0,-38,-74,76);
      c.restore();
    }
  }
  function refresh() {
    const pattern=zenPattern(garden);
    $('name').textContent=pattern.name;$('hint').textContent=pattern.hint;
    $('score').textContent=Math.round(zenScore(garden)*100)+'%';
    if (zenSettled(garden) && !celebrated) {
      celebrated=true;
      const settled=garden;
      onSettled(pattern,message=>{if(canvas.isConnected && garden===settled) $('note').textContent=message;});
    }
    draw();
  }
  function select(next) {
    tool=next;
    for (const id of ['rake','brush']) $(id).setAttribute('aria-pressed',String(id===tool));
    $('note').textContent=tool==='rake'?'Drag the rake along the guide. Match 90% of the sand to settle the garden.':'Sweep over a mistake to smooth just that patch of sand.';
    draw();
  }
  function at(e) {
    const rect=canvas.getBoundingClientRect();
    return {px:(e.clientX-rect.left)*W/rect.width-rim,py:(e.clientY-rect.top)*H/rect.height-rim};
  }
  function comb(here) {
    const dx=here.px-last.px,dy=here.py-last.py;
    if (tool==='rake' && Math.hypot(dx,dy)<7) return false;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/9));
    const direction=directionFromDrag(dx,dy);
    let changed=false;
    for (let i=0;i<=steps;i++) {
      const x=Math.floor((last.px+dx*i/steps)/cell),y=Math.floor((last.py+dy*i/steps)/cell);
      changed=(tool==='brush'?brush(garden,x,y):rake(garden,x,y,direction)) || changed;
    }
    last=here;
    return changed;
  }
  function move(event) {
    if (!event.isPrimary) return;
    pointer=at(event);
    if (last && comb(pointer)) {
      if (!smoothed) onRake?.();
      smoothed=tool==='brush';
      refresh();
    } else draw();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);last=at(e);smoothed=false;move(e);e.preventDefault();
  };
  canvas.onpointermove=move;
  canvas.onpointerleave=()=>{if(!last){pointer=null;draw();}};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if (!e.isPrimary) return;
    if(last && e.type==='pointerup') move(e);
    last=null;if(e.pointerType!=='mouse' || !canvas.matches(':hover')) pointer=null;draw();
  };
  function restart(i){ garden=newGarden(i);celebrated=false;select('rake');refresh(); }
  $('rake').onclick=()=>select('rake');
  $('brush').onclick=()=>select('brush');
  $('smooth').onclick=()=>restart(garden.patternIndex);
  $('next').onclick=()=>restart(garden.patternIndex+1);
  $('guide').onchange=e=>{guide=e.target.checked;draw();};
  $('done').onclick=onClose;
  select('rake');refresh();
}
