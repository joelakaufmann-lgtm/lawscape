import { jurors } from '../data/jury-pool.js';
import { Actor } from '../entities/actor.js';
import { findPath } from '../engine/pathfind.js';
import { gridToScreen } from '../engine/iso.js';
import { GALLERY_SEATS } from '../data/gallery.js';
import { ZONES } from '../world/zones.js';
import { courtRoles, districtFloor } from '../data/mock-court.js';

const cast=new Map(['tailor','widget_exec','linda_office','newsroom'].flatMap(id=>ZONES[id].npcs.map(n=>[n.id,n.look])));
const gallery=[14,16,18,20].flatMap(y=>[20,21].map(x=>({x,y})));
const point=(x,y)=>({x,y});
const bench=new Set(['bench','derek_balam','depo_reporter']);
const trialWitnesses=[
  {id:'tailor',look:cast.get('tailor'),seat:point(16,14),aisle:point(16,13),delay:250},
  {id:'moneybags',look:cast.get('moneybags'),seat:point(16,9),aisle:point(16,10),delay:850},
];
// Use the existing world canvas and its walkability grid. A placed avatar is
// a view of the player, never a move into a solid bench on the account.
export function trialStage(){
  const people=new Map();
  let session='',rev=-1,focus=false,skip=false,judge=null,witness=null;
  function clear(){people.clear();session='';rev=-1;skip=false;focus=false;judge=witness=null;}
  function frame(scene,env,dt,element){
    const {state,roles,gallery:observers,entered={}}=scene;
    const {zone,player,npcs,remotes,me,walkable,view,clock}=env;
    const district=zone.id==='district_court', node=scene.cue;
    const floor=district&&(state.step?districtFloor(state):state);
    const turn=district?floor.turn:node.turn;
    // For a district debrief the jurors and counsel remain until adjournment.
    const closing=!district&&!turn;
    const now=clock();
    if(session!==scene.session){clear();session=scene.session;}
    if(state.rev!==rev){rev=state.rev;skip=false;}
    const staged=[],excluded=new Set(),onFloor=new Set();
    const entry=zone.spawn;
    const place=(id,look,target,sitting,{from=entry,delay=0,seat,pid}={})=>{
      onFloor.add(id);
      const leaving=closing&&!id.startsWith('watch-');
      if(leaving){target=entry;sitting=false;seat=null;}
      let person=people.get(id);
      const arrival=entered[pid];
      const joining=!person||person.pid!==pid||person.arrival!==arrival;
      if(joining){
        person={actor:new Actor(from.x,from.y,look,{speed:6}),pid,arrival};
        people.set(id,person);
      }
      const {actor}=person;
      if(look)actor.look=look;
      const snap=skip||view.reducedMotion?.matches;
      if(person.target?.x!==target.x||person.target?.y!==target.y){
        person.target=target;
        person.start=joining?(arrival??state.at)+delay:state.at;
        const path=findPath(walkable,zone.w,zone.h,actor.tileX,actor.tileY,target.x,target.y);
        actor.stop();actor.activity=null;
        // Do not replay an earlier entrance for someone joining mid-case.
        const stale=joining&&rev>0&&(!arrival||arrival<state.at);
        if(path?.length&&!snap&&!stale&&now-person.start<6500){
          actor.setPath(path);
          person.tick=person.start;
        }else Object.assign(actor,target);
      }
      if(snap||now-person.start>6500){actor.stop();Object.assign(actor,target);}
      if(now<person.start&&!snap)return actor;
      if(actor.walking){
        // Integrate against the shared event clock, including slow frames.
        for(let ms=Math.max(0,now-person.tick);ms>0&&actor.walking;ms-=20)actor.update(Math.min(ms,20)/1000);
        person.tick=now;
      }
      if(leaving&&!actor.walking)return actor;
      actor.activity=sitting&&!actor.walking?'sitting':null;
      if(!actor.walking){
        if(seat)Object.assign(actor,seat);
        actor.facing=actor.x<12?1:-1;
      }
      staged.push({actor,def:{},pid});
      return actor;
    };
    const position=(pid,fallback)=>{
      if(pid&&pid===me)return player.look;
      const remote=remotes.find(r=>r.pid===pid);
      if(remote){excluded.add(pid);return remote.actor.look;}
      return fallback;
    };
    const roaming=pid=>pid&&(pid===me?!element:entered[pid]===null);
    const ids=courtRoles[zone.id],counsel=[];
    const solo=scene.session.startsWith('private-');
    for(const [index,role] of ids.entries()){
      const pid=roles[role],side=index?1:-1;
      if(!scene.cast&&(roaming(pid)||(solo&&!index&&!element))){
        counsel.push(pid===me||solo?player:remotes.find(r=>r.pid===pid)?.actor);
        continue;
      }
      const rising=turn===role;
      const end=district?point(rising?(index?14:10):(index?15:8),rising?7:10):
        rising?point(12,6):point(12+side*4,8);
      const seat=district&&!rising?point(end.x,9):null;
      const fallback=index&&!district?cast.get('linda'):{robotLawClerk:true,suit:index?'#332745':'#234c59'};
      const look=scene.cast?scene.cast.counsel[index]:solo&&index===0?player.look:position(pid,fallback);
      counsel.push(place(role,look,end,!rising,{pid,seat,delay:index*480}));
    }
    let speaker=counsel[ids.indexOf(turn)]||counsel[0]||player;
    if(district){
      const assigned=scene.judge;
      if(assigned){
        const presider=place('judge',scene.cast?assigned.look:{robotJustice:assigned.surname},point(9,1),!!scene.cast,{from:point(3,1)});
        judge=presider.walking?null:scene.cast?{...assigned,actor:presider}:assigned;
        if(judge)staged.splice(staged.findIndex(p=>p.actor===presider),1);
        if(node?.who===state.judge)speaker=judge?point(12,1):presider;
      }
      witness=null;
      for(const {id,look,seat,aisle,delay,from} of scene.cast?.witnesses||trialWitnesses){
        const testifying=id===floor.witness;
        const actor=place(id,look,testifying?point(19,6):aisle,true,
          {from,delay,seat:testifying?null:seat});
        const at=staged.findIndex(p=>p.actor===actor);
        if(testifying&&!actor.walking&&at>=0){
          witness=actor;staged.splice(at,1);
        }
        if(node?.who===id)speaker=witness===actor?point(20,5):actor;
      }
      // Juniper's private walkthrough has no active jury or remote observers.
      if(!scene.cast)for(const [i,id] of (floor.seats||[]).entries()){
        const x=i<9?[1,2,4][i%3]:i===9?2:4, y=3+Math.floor(i/3)*2;
        place('juror-'+id,jurors.get(id).look,i<9?point(x,y+1):point(3,y),true,{seat:point(x,y),delay:400+i*175});
      }
      const reporter=npcs.find(p=>p.def.id==='district_reporter');
      if(reporter)reporter.actor.facing=speaker.x>16?1:-1;
    }else{
      if(!state.sealed){
        const pix=place('pix',cast.get('pix'),point(16,4),false);
        if(node.who==='pix')speaker=pix;
      }
      if(roles.movemo){
        const linda=place('linda',cast.get('linda'),point(17,8),true,{delay:680});
        if(node.who==='linda')speaker=linda;
      }
      if(bench.has(node.who))speaker=point(12,2);
    }
    for(const [index,pid] of observers.entries()){
      if(!pid||roaming(pid))continue;
      const seat=(district?gallery:GALLERY_SEATS)[index];
      place('watch-'+index,position(pid,{robotButler:true}),point(seat.x,seat.y-1),true,{pid,seat});
    }
    for(const id of people.keys())if(!onFloor.has(id))people.delete(id);
    view.trialFrame=element?{rect:element.getBoundingClientRect(),anchor:scene.cast?gridToScreen(16.5,5):gridToScreen(speaker.x,speaker.y),focus}:null;
    const role=solo&&!scene.cast?ids[0]:scene.role;
    const local=element&&staged.find(p=>p.actor===people.get(role==='watch'?'watch-'+observers.indexOf(me):role)?.actor);
    const remaining=npcs.filter(p=>p.def.talk!=='mars_justice'&&(!district||p.def.justiceId!==state.judge));
    // A seated player is drawn by the witness box. Keep the name tag and leave
    // the standing figure out of the room.
    const boxed=scene.cast&&witness&&people.get(scene.role)?.actor===witness
      ?Object.create(witness,{x:{value:20},y:{value:5},draw:{value(){}}}):null;
    return {player:boxed||local?.actor||player,npcs:remaining.concat(staged.filter(p=>p!==local)),remotes:scene.cast?[]:remotes.filter(r=>!excluded.has(r.pid))};
  }
  return {frame,clear,skip:()=>{skip=true;},focus:()=>focus=!focus,get focused(){return focus;},
    get judge(){return judge;},get witness(){return witness;}};
}
