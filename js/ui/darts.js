// Both the lounge prop and the mini-game use a 400-unit board, centred at (0,0).
const sectors = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const turn = Math.PI*2;
const step = turn/20;
const innerBull=8, bull=17, triple=94, outer=160, band=10;
let best = 0;

export function scoreDart(x,y) {
  const r=Math.hypot(x,y);
  if (r>outer) return {label:'Miss',points:0};
  if (r<innerBull) return {label:'Bullseye',points:50};
  if (r<bull) return {label:'Bull',points:25};
  const index=Math.floor((Math.atan2(x,-y)+turn+step/2)/step)%20;
  const n=sectors[index];
  if (r>=outer-band) return {label:'Double '+n,points:2*n};
  if (r>=triple-band && r<=triple) return {label:'Triple '+n,points:3*n};
  return {label:'Single '+n,points:n};
}

function circle(ctx,x,y,r,color) {
  ctx.beginPath(); ctx.arc(x,y,r,0,turn); ctx.fillStyle=color; ctx.fill();
}

export function drawDartboard(ctx) {
  ctx.save();
  circle(ctx,0,0,198,'#755034');
  circle(ctx,0,0,194,'#edcc86');
  circle(ctx,0,0,190,'#102025');
  ctx.font='bold 19px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.strokeStyle='#e0cfa9';ctx.lineWidth=.8;
  sectors.forEach((n,i)=>{
    const a=i*step-Math.PI/2;
    const main = i%2 ? '#f0e1bd' : '#17282b', accent=i%2 ? '#138a6b' : '#c33d30';
    for (const [r,R,color] of [[bull,triple-band,main],[triple-band,triple,accent],
      [triple,outer-band,main],[outer-band,outer,accent]]) {
      ctx.beginPath(); ctx.arc(0,0,R,a-step/2,a+step/2);
      ctx.arc(0,0,r,a+step/2,a-step/2,true);ctx.closePath();
      ctx.fillStyle=color;ctx.fill();ctx.stroke();
    }
    ctx.fillStyle='#fff3d7';ctx.fillText(n,175*Math.cos(a),175*Math.sin(a)+1);
  });
  circle(ctx,0,0,bull,'#108465');ctx.stroke();
  circle(ctx,0,0,innerBull,'#d94431');ctx.stroke();
  ctx.restore();
}

// Use the same clock as walking. In reduced-motion mode the aim stays
// still between throws, with a visible offset that changes after each dart.
export function dartDrift(t, impaired, reduced, index) {
  if (reduced) return impaired ? [[25,-16],[-21,26],[17,20]][index] : [0,0];
  const x=12*Math.sin(t*.0031), y=10*Math.cos(t*.0044);
  if (!impaired) return [x,y];
  return [x+31*Math.cos(t*.0061), y+26*Math.sin(t*.0075)];
}

export function openDarts(openPanel,remaining = () => 0) {
  const body=openPanel('Darts at Shannon’s');
  body.closest('#panel-inner').classList.add('darts-panel');
  body.innerHTML=`<div class="darts">
    <canvas id="dartboard" width="800" height="800" tabindex="0"
      aria-label="Dartboard" aria-describedby="dart-help"></canvas>
    <div class="dart-card">
      <div aria-live="polite" aria-atomic="true">
        <span class="dart-kicker"></span>
        <div class="dart-total"></div>
        <ol class="throws"></ol>
      </div>
      <p id="dart-effect" hidden></p>
      <p id="dart-help">Click or tap to throw. Watch the moving ring, or use arrow keys to aim and Space to throw.</p>
      <button class="dart-replay" hidden>Play again</button>
    </div></div>`;
  const board=body.querySelector('canvas'), ctx=board.getContext('2d');
  const replay=body.querySelector('.dart-replay');
  const help=body.querySelector('#dart-help'), instructions=help.textContent;
  const background=document.createElement('canvas');
  background.width=background.height=800;
  const bg=background.getContext('2d');
  bg.setTransform(2,0,0,2,400,400);drawDartboard(bg);
  const shots=[];
  const effect=body.querySelector('#dart-effect');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x=0, y=-62, dx=0, dy=0, frame, seconds;
  function drift(t) {
    const left=Math.ceil(remaining()/1000);
    if (left!==seconds) {
      effect.hidden=left<=0;
      effect.textContent=left>0 ? 'Unsteady aim · '+left+'s' : '';
      seconds=left;
    }
    [dx,dy]=dartDrift(t,left>0,reduce,shots.length);
  }
  function update() {
    const total=shots.reduce((s,shot)=>s+shot.points,0);
    const done=shots.length===3;
    if (done) best=Math.max(best,total);
    body.querySelector('.dart-kicker').textContent=done ? 'Round complete' : 'Throw '+(shots.length+1)+' of 3';
    body.querySelector('.dart-total').textContent=total+' pts';
    body.querySelector('.throws').innerHTML=[0,1,2].map(i=>
      `<li><span>0${i+1}</span> ${shots[i]?.label ?? '—'} <b>${shots[i]?.points ?? ''}</b></li>`).join('');
    if (done) effect.hidden=true;
    help.textContent=done ? 'Best this session · '+best+' pts' : instructions;
    replay.hidden=!done;
    if (done) replay.focus();
    else board.focus({preventScroll:true});
  }
  function draw(t) {
    if (!board.isConnected || board.closest('#panel').classList.contains('hidden')) return;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,800,800);ctx.drawImage(background,0,0);
    ctx.setTransform(2,0,0,2,400,400);
    for (const [i,shot] of shots.entries()) {
      circle(ctx,shot.x,shot.y,9,'#081a1d');circle(ctx,shot.x,shot.y,7,'#ffcc75');
      ctx.fillStyle='#142b2c'; ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.fillText(i+1,shot.x,shot.y+3);
    }
    if (shots.length===3) return;
    drift(t);
    ctx.beginPath();ctx.arc(x+dx,y+dy,9,0,turn);
    ctx.lineWidth=4; ctx.strokeStyle='#13262d';ctx.stroke();
    ctx.lineWidth=2; ctx.strokeStyle='#95fff4';ctx.stroke();
    circle(ctx,x+dx,y+dy,2,'#fff');
    frame=requestAnimationFrame(draw);
  }
  function aim(event) {
    const b=board.getBoundingClientRect();
    x=400*(event.clientX-b.left)/b.width-200;
    y=400*(event.clientY-b.top)/b.height-200;
  }
  function play() {
    if (shots.length>=3) return;
    if (seconds===undefined || Boolean(seconds)!==(remaining()>0) || reduce) drift(performance.now());
    shots.push({x:x+dx,y:y+dy,...scoreDart(x+dx,y+dy)});
    update();
  }
  board.onpointermove=aim;
  board.onclick=e=>{if (e.detail) aim(e); play();};
  board.onkeydown=e=>{
    const move={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[e.key];
    if (!move && ![' ','Enter'].includes(e.key)) return;
    e.preventDefault();e.stopPropagation();
    if (move) {
      x=Math.max(-180,Math.min(180,x+move[0]));
      y=Math.max(-180,Math.min(180,y+move[1]));
    } else if (!e.repeat) play();
  };
  replay.onclick=()=>{
    cancelAnimationFrame(frame);
    shots.length=0; seconds=undefined; x=0; y=-62; update(); frame=requestAnimationFrame(draw);
  };
  update();frame=requestAnimationFrame(draw);
}
