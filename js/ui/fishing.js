import { Actor } from '../entities/actor.js';
import { appearanceLook } from '../data/appearance.js';
import { state } from '../state.js';
import { FISH,reelState } from '../dome-life.js';

function oval(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
}
function fish(ctx,x,y,kind,t){
  ctx.save();ctx.translate(x,y);
  const glass=kind==='glass',jaw=kind==='jaw';
  const body=glass?'#73eee6ad':jaw?'#d9676b':'#c5dc51',fin=glass?'#9cfcff':jaw?'#eeac67':'#f89543';
  ctx.fillStyle=fin;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(72,-27);ctx.lineTo(62,0);ctx.lineTo(75,23);ctx.fill();
  for(let i=0;i<4;i++)oval(ctx,i*10-8,-19,5,11+5*Math.sin(i),fin);
  oval(ctx,0,0,46,27,body);ctx.strokeStyle='#f6e0aa';ctx.lineWidth=1.6;ctx.stroke();
  oval(ctx,2,15,32,9,'#fffad283');
  if(glass){
    oval(ctx,10,0,9,9,'#d6977b');oval(ctx,10+18*Math.cos(t*4),10*Math.sin(t*4),4,4,'#fffad7');
  }else for(let i=0;i<6;i++)oval(ctx,i*7-10,Math.sin(i)*5,2,3,'#64335188');
  for(const [u,v] of kind==='mud'?[[-34,-11],[-18,-18],[-22,-34]]:[[-26,-10]]){
    oval(ctx,u,v,10,11,fin);oval(ctx,u,v,8,9,'#fff6c5');oval(ctx,u-3+Math.cos(t*3),v,4,6,'#192338');
    oval(ctx,u-5,v-3,1.8,2,'white');
  }
  if(jaw){
    ctx.translate(-17,10);ctx.rotate(-.55*Math.max(0,Math.sin(Math.min(t*11,4*Math.PI))));
    ctx.fillStyle='#61333a';ctx.fillRect(-45,-3,45,10);ctx.fillStyle=fin;ctx.fillRect(-50,-8,14,22);
  }else oval(ctx,-39,5,8,4,'#5d3353');
  ctx.restore();
}

function paint(ctx,actor,phase,elapsed,line,kind,still){
  const t=still?0:elapsed/1000,cast=phase==='wait'||phase==='bite',fight=phase==='fight',caught=phase==='landed';
  const grad=ctx.createLinearGradient(0,0,0,288);
  for(const [i,c] of [[0,'#954e58'],[.35,'#f7ae74'],[.36,'#548a91'],[1,'#102c43']])grad.addColorStop(i,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,720,288);
  oval(ctx,552,66,37,37,'#ffe8ac');
  // Western rim of the crater and the reflected strip of sun on the water.
  for(let n=0;n<3;n++){
    ctx.fillStyle=['#b36451','#803f48','#462f42'][n];
    ctx.beginPath();ctx.moveTo(0,110);
    for(let i=0;i<=72;i++){
      const x=i*10,valley=1-.82*Math.exp(-((x-540)**2)/3500);
      const h=(42-10*n+13*Math.sin(i*.17+n)+10*Math.sin(i*.53+n)+Math.cos(i*1.7)*3)*valley;
      ctx.lineTo(x,105-h+n*2);
    }
    ctx.lineTo(720,110);ctx.closePath();ctx.fill();
  }
  for(let i=0;i<44;i++){
    const w=9+15*Math.sin(i*4+t)+i*.88;
    ctx.fillStyle='rgba(255,218,146,'+(.58-i*.012)+')';
    ctx.fillRect(554-w/2+10*Math.sin(i*23+t),111+i*3.5,w,1+i%3);
  }
  for(let i=0;i<110;i++){
    ctx.fillStyle=i%3===0?'#f9dc9875':'#9ce9d837';
    ctx.fillRect((i*151+11*Math.sin(t+i))%708,124+(i*47)%160,9+i%20,1.4);
  }
  for(let i=0;i<7;i++){
    ctx.fillStyle=i%2?'#966043':'#a76b49';ctx.fillRect(i*35,233,34,37);
    ctx.fillStyle='#462532';ctx.fillRect(i*35,270,34,17);
  }
  const reach=cast&&!still?Math.min(1,t*1.8):1;
  const x=caught?278:fight?554-206*line.progress+Math.sin(t*9)*12:216+336*reach;
  const y=caught?94:202+(phase==='bite'?15:0)+Math.sin(t*5)*3-95*Math.sin(reach*Math.PI);
  const tipX=caught?240:342-95*(1-reach),tipY=caught?23:47+(line.tension||0)*76;
  actor.gripY=caught?-50:-44+(1-reach)*-6+Math.sin(t*4)*(fight?1.3:.3);
  const hand=242+2.15*actor.gripY;
  ctx.beginPath();ctx.moveTo(159,hand+15);ctx.lineTo(171,hand);ctx.quadraticCurveTo(268,6,tipX,tipY);ctx.lineWidth=6;ctx.strokeStyle='#263044';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle='#ffce7f';ctx.stroke();
  oval(ctx,192,hand-16,11,11,'#313747');oval(ctx,192,hand-16,6,6,'#ebaf65');
  oval(ctx,192+4*Math.cos(t*10),hand-16+4*Math.sin(t*10),2,2,'#72503b');
  ctx.save();ctx.translate(128,242);ctx.scale(2.15,2.15);actor.draw(ctx,0,0,t,true);ctx.restore();
  ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.quadraticCurveTo((tipX+x)/2,y-48,x,y);ctx.strokeStyle='#fffce3';ctx.lineWidth=1.3;ctx.stroke();
  if(caught){fish(ctx,x+43,y-2,kind,t);return;}
  if(cast||fight)oval(ctx,x+Math.sin(t*3)*48,y+16,38,8,'#061b2b8a');
  if(reach===1)for(let i=0;i<3;i++){
    const r=8+(i*16+t*23)%47;
    ctx.beginPath();ctx.ellipse(x,y+5,r,r*.21,0,0,Math.PI*2);ctx.strokeStyle='#a3f9ff82';ctx.stroke();
  }
  if(phase==='bite'||fight||cast&&t>.55&&t<.92){
    for(let i=0;i<14;i++)oval(ctx,x+Math.cos(i*9)*35,y-3-Math.abs(Math.sin(i+t*5))*24,2,4,'#c0f7fe');
  }
  if(phase!=='bite'){ctx.fillStyle='#fff5cf';ctx.fillRect(x-2,y-21,4,28);oval(ctx,x,y-5,7,8,'#ff5844');}
}

export function fishAtPond(ui,guide){
  const {page,button,add,act,sound,onDispose}=ui;
  const box=page('Tudor Pond','CATCH & RELEASE','Fish the shallows','Tap or press Space on the full dip. Hold to reel, release when the fish surges.');
  const canvas=add(box,'canvas');canvas.width=720;canvas.height=288;canvas.style.cssText='width:100%;display:block;border-radius:12px';
  const ctx=canvas.getContext('2d'),actor=new Actor(0,0,appearanceLook(state,state.apprenticeship.equipped));
  actor.activity='fishing';
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cue=add(box,'strong','Watch the float for a full dip.','bite-cue');cue.setAttribute('role','status');
  const tension=add(box,'progress');tension.setAttribute('aria-label','Line tension');tension.hidden=true;tension.style.width='100%';
  let phase='idle',start=performance.now(),cast,live=true,raf,toggles=[],kind,line={};
  const control=button(box,'Cast',async()=>{
    try{await press();}
    catch(e){release();switchTo('lost',e.message||'Check your line and try again.','Cast again');}
  },'primary');
  control.style.touchAction='none';
  const label=add(box,'label'),assist=add(label,'input');assist.type='checkbox';label.append(' Assisted · 4.2 second bite window and automatic tension');
  const field=add(box,'div');guide(field);
  function switchTo(next,message,buttonText){
    phase=next;start=performance.now();cue.textContent=message;control.textContent=buttonText;
    tension.hidden=phase!=='fight';assist.disabled=!['idle','landed','lost'].includes(phase);
  }
  function release(){if(cast)act({type:'cancel_cast',id:cast.id}).catch(()=>{});cast=null;}
  async function press(){
    if(!live||phase==='working'||phase==='fight')return;
    if(phase==='wait'||phase==='bite'){
      phase='working';
      const {result}=await act({type:'reel',id:cast.id});
      if(!live)return;
      if(!result.hooked){cast=null;return switchTo('lost',result.early?'Just a ripple. Wait for the full dip.':'The fish got away.','Cast again');}
      toggles=[];switchTo('fight','Reel!','Hold to reel');return;
    }
    phase='working';line={};kind=null;
    const {result}=await act({type:'cast',assist:assist.checked});cast=result;
    if(!live)return release();
    switchTo('wait','A shadow in the water…','Hook');sound('click');
  }
  async function land(){
    phase='working';
    try{
      const {result}=await act({type:'land_fish',id:cast.id,toggles});
      if(!live)return;
      cast=null;
      if(!result.caught)return switchTo('lost',result.snapped?'The line snapped. Ease off on surges.':'It slipped away.','Cast again');
      kind=result.kind;const [name,oddity]=FISH[kind];
      switchTo('landed',name+' · '+result.size+' cm'+(result.best?' · New best!':'')+' '+oddity,'Release and cast again');
      field.replaceChildren();guide(field);sound('good');
    }catch{release();switchTo('lost','The line slipped.','Cast again');}
  }
  function frame(){
    if(!live)return;
    const ms=performance.now()-start;
    if(phase==='wait'&&ms>=cast.bite){phase='bite';cue.textContent='Full dip! Hook now!';sound('mail');}
    if(phase==='bite'&&ms>=cast.bite+cast.windowMs){release();switchTo('lost','It slipped away. Try the assisted window.','Cast again');}
    if(phase==='fight'){
      line=reelState(ms,toggles,assist.checked);tension.value=line.tension;
      const hint=(line.surge||line.tension>.72?'Ease off!':'Reel!')+' · '+Math.floor(line.progress*100)+'% landed';
      if(cue.textContent!==hint)cue.textContent=hint;
      tension.style.accentColor=line.tension>.72?'#ff6b4a':'#56c6c4';
      if(line.landed||line.snapped||line.escaped)land();
    }
    paint(ctx,actor,phase,ms,line,kind,still);
    raf=requestAnimationFrame(frame);
  }
  function toggle(down){
    if(phase==='fight'&&!assist.checked&&!!(toggles.length%2)!==down&&toggles.length<100)
      toggles.push(Math.floor(performance.now()-start));
  }
  control.onpointerdown=e=>{control.setPointerCapture(e.pointerId);toggle(true);};
  control.onpointercancel=control.onpointerup=()=>toggle(false);
  const key=e=>{
    if(![' ','Enter'].includes(e.key)||e.target===assist)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(phase==='fight')toggle(e.type==='keydown');else if(e.type==='keydown')control.click();
  };
  for(const type of ['keydown','keyup'])window.addEventListener(type,key,true);
  onDispose(()=>{live=false;cancelAnimationFrame(raf);release();for(const type of ['keydown','keyup'])window.removeEventListener(type,key,true);});
  frame();control.focus({preventScroll:true});
}
