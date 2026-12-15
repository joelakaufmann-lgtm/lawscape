import { WorldRenderer } from '../engine/renderer.js';
import { gridToScreen } from '../engine/iso.js';
import { texture } from '../engine/habitat.js';
import { counselLook } from '../entities/advocates.js';
import { ARGUMENT_CHAPTERS, SUBMISSION_START } from '../data/argument.js';
import { Actor } from '../entities/actor.js';
import { rounded, polygon } from '../entities/robots.js';
import { GALLERY_SEATS, PROCESSION_MS } from '../data/gallery.js';
import { chairRow } from '../data/mars-court.js';
import { ZONES } from './zones.js';

// The actual game zones and their depth-sorted props. The scheduled recess
// controller and the rotating practice light stay outside the recording.
const hall=ZONES.great_hall;
const room={...ZONES.courtroom,props:ZONES.courtroom.props.map(p=>
  p.type==='scotusbench'?{...p,getCourt:undefined}:p.type==='lectern'?{...p,hearing:true}:p)};
const bench=room.props.find(p=>p.type==='scotusbench');
const entrance=[12,20];
const lectern=[12,5.62];
const routes={
  sauer:[[12,17],lectern],
  katyal:[[12,18.5],[12,8],[10,8],[10,7]],
  gutman:[entrance,[12,8],[14,8],[14,7]],
};
// The path to each chair goes behind the counsel tables via the center aisle.
// Only the transitions between argument sections require a change of advocate.
const aisles=Object.fromEntries(Object.entries({sauer:9,katyal:10,gutman:14}).map(([id,x])=>{
  const out=[lectern,[12,8],[x,8],[x,7]];
  return [id,{out,back:[...out].reverse(),length:9-lectern[1]+Math.abs(x-12)}];
}));

export function stageCounsel(actor,id,seconds,reduced=false) {
  const {out,back,length}=aisles[id];
  actor.recordingTime=seconds;
  for(let i=0;i<ARGUMENT_CHAPTERS.length;i++){
    const chapter=ARGUMENT_CHAPTERS[i];
    if(id!==chapter.counsel)continue;
    const exit=ARGUMENT_CHAPTERS[i+1]?.start??SUBMISSION_START;
    // The first walk is part of the procession. Keep time for a stand-up
    // before walking, a moment at the lectern and a sit-down on return.
    const approach=chapter.ready-.23;
    const rise=approach-length/2.45-.32;
    if(i && seconds<rise)continue;
    if(i && seconds<approach) {
      if(reduced)break;
      if(seconds<rise+.32){
        followRoute(actor,out,10,1,true);
        actor.seatProgress=1-ease(clamp((seconds-rise)/.32));
        if(id==='gutman')actor.facing=-1;
      } else followRoute(actor,back,seconds-rise-.32,2.45);
      return 'approaching';
    }
    if(seconds<exit+.12) {
      followRoute(actor,back,10,1);
      return 'lectern';
    }
    const speed=exit===SUBMISSION_START?3.5:2.6;
    if(!reduced && seconds<exit+.12+length/speed+.32) {
      followRoute(actor,out,seconds-exit-.12,speed,true);
      if(!actor.walking && id==='gutman')actor.facing=-1;
      return 'returning';
    }
  }
  followRoute(actor,out,10,1,true);
  if(id==='gutman')actor.facing=-1;
  return 'seated';
}

const visitors=[
  {look:{suit:'#476e79',skin:3,hairStyle:6,hair:4,tie:'#e0b06c'},x:14},
  {look:{suit:'#814443',skin:1,hairStyle:3,hair:2,tie:'#f6ca74'},x:15},
];

export function audiencePath(seat) {
  const {x,y}=GALLERY_SEATS[seat];
  return [entrance,[12,y+1],[x,y+1],[x,y]];
}

// Evaluate a path at an absolute time. A spectator joining partway through
// sees the same gestures and destinations, even after a suspended tab.
export function followRoute(actor,route,seconds,speed,sit=false) {
  let distance=Math.max(0,seconds)*speed;
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1], [u,v]=route[i];
    const length=Math.hypot(u-x,v-y);
    if(distance<length) {
      actor.x=x+(u-x)*distance/length;
      actor.y=y+(v-y)*distance/length;
      actor.facing=u-x>v-y?1:-1;
      actor.activity=null;
      if(actor.path[0]?.x!==u||actor.path[0]?.y!==v)actor.setPath([{x:u,y:v}]);
      return false;
    }
    distance-=length;
  }
  actor.stop();
  [actor.x,actor.y]=route.at(-1);
  actor.activity=sit?'sitting':null;
  actor.seatProgress=sit?ease(clamp(distance/(.32*speed))):1;
  actor.facing=1;
  return true;
}

function person(look) {
  return {def:{},actor:new Actor(12,20,look)};
}
function tag(view,at,text,lift,color,below=false) {
  const {ctx,dpr,viewScale,canvas}=view;
  const point=view.worldToScreen(at.x,at.y);
  const y=point.y-lift*viewScale+(below?14:-15);
  if(y<8||y>canvas.clientHeight-6||point.x<0||point.x>canvas.clientWidth)return;
  ctx.save();
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const size=canvas.clientWidth<520?10:12;
  ctx.font='bold '+size+'px Arial';
  ctx.textAlign='center';
  const width=Math.ceil(ctx.measureText(text).width)+18;
  const x=Math.max(width/2+1,Math.min(canvas.clientWidth-width/2-1,point.x));
  ctx.shadowColor='#18101aea';ctx.shadowBlur=6;
  rounded(ctx,x-width/2,y-10,width,19,5,'#0a1e2a');
  ctx.shadowBlur=0;
  const sign=below?-1:1;
  polygon(ctx,[[x-5,y+sign*9],[x+5,y+sign*9],[x,y+sign*14]],color);
  ctx.fillStyle=color;
  ctx.fillText(text,x,y+size*.32);
  ctx.restore();
}

const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>n*n*(3-2*n);
// Restore the cutaway's foreground doors as the viewer leaves the gallery.
function exitDoors(view,opening,player){
  const {ctx,viewScale}=view;
  const p=view.worldToScreen(12,20);
  const viewer=view.worldToScreen(player.x,player.y);
  ctx.save();ctx.setTransform(view.dpr,0,0,view.dpr,0,0);ctx.translate(p.x,p.y);ctx.scale(viewScale,viewScale);
  ctx.transform(1,.5,0,1,0,0);
  ctx.shadowColor='#13050399';ctx.shadowBlur=6;
  const trim=ctx.createLinearGradient(0,-139,0,0);
  trim.addColorStop(0,'#f7ca7d');trim.addColorStop(.15,'#a46a35');trim.addColorStop(1,'#48210e');
  ctx.fillStyle=trim;
  ctx.fillRect(-61,-143,122,11);
  for(const side of [-1,1]){
    // Cut away the near jamb while it crosses the viewer’s line of sight.
    const distance=Math.abs((viewer.x-p.x)/viewScale-side*50);
    ctx.globalAlpha=.12+.88*ease(clamp((distance-26)/28));
    ctx.fillRect(side*55-6,-136,12,141);
    ctx.save();ctx.translate(side*49,0);
    const angle=ease(clamp(opening))*1.47;
    ctx.transform(-side*Math.cos(angle)-Math.sin(angle)*.28,Math.sin(angle)*.55,0,1,0,0);
    ctx.fillStyle='#422012';ctx.fillRect(0,-132,49,132);
    ctx.strokeStyle='#dcaa68';ctx.lineWidth=2;
    ctx.strokeRect(2,-129,45,125);
    for(const top of [-122,-61]){
      ctx.fillStyle='#67351e';ctx.fillRect(8,top,32,51);ctx.strokeRect(8,top,32,51);
      ctx.strokeStyle='#311408';ctx.strokeRect(12,top+4,24,43);ctx.strokeStyle='#bf915a';
    }
    ctx.fillStyle='#ffcc67';ctx.fillRect(41,-74,4,15);
    ctx.restore();
  }
  ctx.restore();
}

export function argumentGallery(canvas,options) {
  const {assets,online,player=new Actor(5,17,{skin:2,hairStyle:5,suit:'#255165',tie:'#f1c579'}),direct}=options;
  const framing={assets};
  const view=new WorldRenderer(canvas,framing);
  const reduced=!!view.reducedMotion?.matches;
  for(const file of ['room-great_hall','room-courtroom','pillar','walnutdesk'])texture(file,assets);
  const lawyers=Object.entries(routes).map(([id,path],i)=>({
    ...person(counselLook(id)),id,path,hall:[[4,11+i*2],[4,1]]
  }));
  const observers=visitors.map(v=>({...person(v.look),path:[entrance,[12,18],[v.x,18],[v.x,17]]}));
  const officials=room.npcs.map(n=>({def:n,actor:new Actor(n.x,n.y,typeof n.look==='function'?n.look():n.look)}));
  const hallPath=[[player.x,player.y],[4,player.y],[4,1]];
  const walkSeconds=(Math.abs(player.x-4)+Math.abs(player.y-1))/5.6;
  const start=performance.now();
  let entered=!!direct,requested=!!direct,entryTime=direct?start:null,skip=reduced&&!online,mode='room';
  let lastTime=0,previousScene,joined=false,lastRoster='',lastSession;
  const local={seat:0,pid:'local',enteredAt:0};
  const seatedMessage='You are seated in the public gallery.';
  function frame(delta,scene,target) {
    const mix=reduced||scene!==previousScene?1:1-Math.exp(-delta*7);
    for(const key of ['x','y','width','height'])framing[key]=mix===1?target[key]:framing[key]+mix*(target[key]-framing[key]);
    previousScene=scene;
  }
  function render(now,speaker,position=0) {
    const dt=Math.max(0,now-lastTime)/1000;
    lastTime=now;
    const elapsed=(now-start)/1000;
    if(!requested && (reduced || skip || elapsed>=walkSeconds)){
      requested=true;
      Promise.resolve(options.enterCourt?.()).then(ok=>{
        if(ok===false) { options.failed?.(); return; }
        entryTime=performance.now();
        entered=true;
      }).catch(()=>options.failed?.());
    }
    const live=options.session?.();
    if(!entered || (online&&!live&&!lastSession)){
      const visible=[];
      if(!requested){
        for(const l of lawyers)if(!followRoute(l.actor,l.hall,elapsed,6))visible.push(l);
        followRoute(player,hallPath,elapsed,5.6);
      }
      const focus=gridToScreen(player.x,player.y);
      frame(dt,'hall',{x:focus.x+35,y:focus.y-88,width:684,height:365});
      view.render(hall,player,visible,null,now/1000);
      tag(view,player,'You',0,'#ffda87',true);
      if(canvas.dataset.phase!=='hall')canvas.dataset.phase='hall';
      return {waiting:true,notice:requested?'Opening the courtroom doors…':'You follow counsel through the Great Hall.'};
    }
    if(live)lastSession=live;
    const session=live||lastSession;
    const clock=online?session.now+(now-session.receivedAt):now-entryTime;
    const offset=online?clock-session.startedAt:skip?PROCESSION_MS:clock;
    const elapsedRoom=reduced?10:offset/1000;
    const audience=online?session.seats:[local];
    const own=online?audience.find(entry=>entry.pid===options.pid):local;
    if(!own)return {waiting:true,notice:'Taking your seat…'};
    const stage=[...officials];
    const seconds=online?(offset-PROCESSION_MS)/1000:position;
    let atLectern='', moving=false;
    for(const l of lawyers){
      if(offset<PROCESSION_MS) {
        followRoute(l.actor,l.path,elapsedRoom,3.35,l.id!=='sauer');
        if(!l.actor.walking && l.id==='gutman')l.actor.facing=-1;
      } else {
        const pose=stageCounsel(l.actor,l.id,seconds,reduced);
        if(pose==='lectern')atLectern=l.id;
        if(pose==='approaching'||pose==='returning')moving=true;
      }
      stage.push(l);
    }
    if(canvas.dataset.lectern!==atLectern)canvas.dataset.lectern=atLectern;
    for(const [i,n] of observers.entries()){
      const since=elapsedRoom-1.08-i*.5;
      if(since>=0){
        followRoute(n.actor,n.path,since,3.25,true);
        stage.push(n);
      }
    }
    const others=[];
    for(const entry of audience) {
      const me=entry===own;
      const guest=me?{actor:player,name:'You'}:options.remote?.(entry.pid);
      if(!guest)continue;
      const since=entry.enteredAt===session?.startedAt || !online ? elapsedRoom-.55 : (clock-entry.enteredAt)/1000;
      const path=audiencePath(entry.seat);
      const settled=followRoute(guest.actor,path,reduced?10:since,3.25,true);
      if(!settled || guest.actor.seatProgress<1)moving=true;
      if(me)joined=settled;
      else if(since>=0)others.push(guest);
    }
    const posse=others.map(r=>r.name).join(', ');
    if(posse!==lastRoster) {
      canvas.dataset.neighbors=posse;
      lastRoster=posse;
    }
    // The camera follows the procession into the real room, then holds the
    // dais, lectern and the viewer's bench together. Close-ups are optional.
    const pull=ease(clamp((elapsedRoom-.35)/3.65));
    const gallery=gridToScreen(player.x,player.y);
    const seatsWide=audience.some(p=>p.seat>=3);
    const wide=seatsWide?{x:50,y:254,width:1060,height:553}:{x:130,y:246,width:864,height:504};
    const target=mode==='bench'?{x:269,y:174,width:620,height:369}
      :mode==='gallery'?{x:gallery.x+40,y:gallery.y-50,width:458,height:267}
      :{x:-79+(wide.x+79)*pull,y:404+(wide.y-404)*pull,width:556+(wide.width-556)*pull,height:320+(wide.height-320)*pull};
    frame(dt,'courtroom',target);
    view.flags=options.flags?.();
    view.render(room,player,stage,null,now/1000,others);
    if(!player.walking||elapsedRoom>.4)tag(view,player,'You',-3,'#ffdc8b',true);
    for(const r of others)if(!r.actor.walking && (others.length<3 || mode==='gallery')){
      tag(view,r.actor,r.name.split(' ')[0].slice(0,12),70,'#f4dfa9');
    }
    const counsel=lawyers.find(l=>l.id===speaker);
    if(counsel)tag(view,counsel.actor,speaker[0].toUpperCase()+speaker.slice(1),86,'#88ffda');
    else if(speaker && speaker!=='room'){
      const i=bench.seats.findIndex(c=>c.surname.toLowerCase()===speaker);
      if(i>=0)tag(view,{x:bench.x+i,y:bench.y+chairRow(i)},bench.seats[i].surname,104,'#88ffda');
    }
    const phase=offset<PROCESSION_MS?'entering':'hearing';
    if(canvas.dataset.phase!==phase)canvas.dataset.phase=phase;
    if(canvas.dataset.seat!==String(own.seat))canvas.dataset.seat=String(own.seat);
    const status=joined?'sitting':'walking';
    if(canvas.dataset.activity!==status)canvas.dataset.activity=status;
    return {waiting:offset<PROCESSION_MS, moving, seconds:(offset-PROCESSION_MS)/1000,
      notice:joined?seatedMessage+' Counsel are taking their places.':'You walk down the aisle to the gallery behind the brass rail.',
      names:posse,seat:own.seat,seated:joined};
  }
  let departure;
  function walkOut(now){
    if(reduced||!entered)return true;
    if(!departure){
      const path=audiencePath(Number(canvas.dataset.seat)||0).reverse();
      // Only backtrack the part already walked during an early exit.
      if(!joined){
        if(player.x===12)path.splice(0,2);
        else if(player.y>=path[1][1])path.shift();
        path[0]=[player.x,player.y];
      }
      path.push([12,21.5]);
      const speed=2.7;
      departure={start:now,path,speed,duration:path.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-path[i][0],y-path[i][1])/speed,0)};
    }
    const {start:pathStart,path,duration}=departure;
    const seconds=(now-pathStart)/1000,walk=seconds-.26;
    const outside=walk>=duration;
    if(!outside&&joined&&walk<0)player.seatProgress=1-ease(clamp(seconds/.26));
    else if(!outside)followRoute(player,path,walk,departure.speed);
    else followRoute(player,[[4,1],[4,online?3:17],...(online?[]:[[5,17]])],walk-duration,6);
    const pos=gridToScreen(player.x,player.y);
    const phase=outside?'leaving-hall':'leaving-court';
    frame(.03,phase,{x:pos.x,y:pos.y-60,width:490,height:278});
    canvas.dataset.phase=phase;
    canvas.dataset.activity=player.walking?'walking':'standing';
    view.render(outside?hall:room,player,outside?[]:[...officials,...observers,...lawyers],null,now/1000);
    if(!outside)exitDoors(view,(walk-duration+2.9)/.8,player);
    tag(view,player,'You',-4,'#ffdc8b',true);
    return outside&&walk-duration>(online ? .62 : 2.84);
  }
  return {
    walkOut,render, setView(value){mode=value;}, skip(){if(!online)skip=true;},
    stop(){
      player.stop();player.activity=null;player.backView=false;player.seatProgress=1;
      if(entered)Object.assign(player,room.spawn);
    }
  };
}
