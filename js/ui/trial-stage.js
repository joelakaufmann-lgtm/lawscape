import { Actor } from '../entities/actor.js';
import { findPath } from '../engine/pathfind.js';
import { gridToScreen } from '../engine/iso.js';
import { GALLERY_SEATS } from '../data/gallery.js';
import { ZONES } from '../world/zones.js';
import { courtRoles } from '../data/mock-court.js';

const cast=new Map(['tailor','widget_exec','linda_office','newsroom'].flatMap(id=>ZONES[id].npcs.map(n=>[n.id,n.look])));
const gallery=[14,16,18,20].flatMap(y=>[20,21].map(x=>({x,y})));
const point=(x,y)=>({x,y});
const bench=new Set(['bench','derek_balam','depo_reporter']);

// The staging view owns temporary actors only. Account coordinates, paths and
// the ordinary room continue to be authoritative after a player stands up.
export function trialStage(){
  let people=new Map(), key='',focus=false,skip=false,judge=null,witness=null,anchor;
  function clear(){people.clear();key='';skip=false;focus=false;judge=witness=null;}
  function frame(scene,env,dt,element){
    const {state,roles,gallery:observers}=scene;
    const {zone,player,npcs,remotes,me,walkable,view,clock}=env;
    const district=zone.id==='district_court';
    const node=scene.cue, turn=node.turn, choice=state.step;
    const closing=!turn;
    const now=clock(), elapsed=Math.max(0,now-state.at);
    const next=scene.session+'|'+state.rev;
    const changed=next!==key;
    if(changed){key=next;skip=false;}
    const snap=skip||scene.instantRev===state.rev||view.reducedMotion?.matches;
    const staged=[], excluded=new Set();
    const entry=district?point(12,20):point(12,19);
    const speed=7.2;
    const place=(id,look,target,sitting,from=entry,delay=0)=>{
      const leaving=closing&&!id.startsWith('watch-');
      if(leaving){
        target=id==='judge'?point(3,1):entry;
        sitting=false;
      }
      let person=people.get(id);
      if(!person){
        person={actor:new Actor(from.x,from.y,look,{speed}),start:now,target:null};
        people.set(id,person);
      }
      const {actor}=person;
      if(look)actor.look=look;
      if(person.target?.x!==target.x||person.target?.y!==target.y){
        person.target=target;person.start=state.at+delay;
        const path=findPath(walkable,zone.w,zone.h,actor.tileX,actor.tileY,target.x,target.y);
        actor.stop();
        actor.activity=null;
        if(path?.length&&!snap&&elapsed<5200){
          actor.setPath(path);
          // A late arrival sees the current beat instead of a replay.
          person.tick=person.start;
        }else Object.assign(actor,target);
      }
      if(snap||now-person.start>5300){if(actor.walking)actor.stop();Object.assign(actor,target);}
      if(now<person.start&&!snap)return actor;
      // Integrate against the shared event clock, even when rendering is slow.
      if(actor.walking){
        for(let ms=Math.max(0,now-person.tick);ms>0&&actor.walking;ms-=20)actor.update(Math.min(ms,20)/1000);
        person.tick=now;
      }
      if(leaving&&!actor.walking)return actor;
      actor.activity=sitting&&!actor.walking?'sitting':null;
      actor.facing=actor.x<12?1:-1;
      staged.push({actor,def:{}});
      return actor;
    };
    const position=(pid,fallback)=>{
      if(pid&&pid===me)return player.look;
      const remote=remotes.find(r=>r.pid===pid);
      if(remote){excluded.add(pid);return remote.actor.look;}
      return fallback;
    };
    const ids=courtRoles[zone.id], counsel=[];
    for(const [index,role] of ids.entries()){
      const pid=roles[role], side=index?1:-1;
      const rising=turn===role, end=district?point(rising?(index?14:10):(index?15:8),rising?7:10):rising?point(12,5):point(12+side*4,8);
      const fallback=index&&!district?cast.get('linda'):{robotLawClerk:true,suit:index?'#332745':'#234c59'};
      const look=scene.session.startsWith('private-')&&index===0?player.look:position(pid,fallback);
      const actor=place(role,look,end,!rising,entry,index*480);
      counsel.push(actor);
    }
    let speaker=counsel[ids.indexOf(turn)]||counsel[0];
    if(district){
      const assigned=scene.judge;
      if(assigned){
        const presider=place('judge',{robotJustice:assigned.surname},point(9,1),false,point(3,1));
        judge=closing||presider.walking?null:assigned;
        if(judge)staged.splice(staged.findIndex(p=>p.actor===presider),1);
        if(node.who===state.judge)speaker=closing?presider:point(12,1);
      }
      const onStand=['direct','leading','ruling','seen','story','limit'].includes(choice)?'tailor':
        ['defendant','attack','receipt'].includes(choice)?'moneybags':null;
      witness=null;
      for(const id of ['tailor','moneybags']){
        const testifying=id===onStand;
        const seat=id==='moneybags'?point(16,10):point(18,13);
        const actor=place(id,cast.get(id),testifying?point(19,6):seat,true,entry,id==='tailor'?250:850);
        if(testifying&&!actor.walking&&staged.some(p=>p.actor===actor)){
          witness=actor;staged.splice(staged.findIndex(p=>p.actor===actor),1);
        }
        if(node.who===id)speaker=testifying?point(20,5):actor;
      }
      const reporter=npcs.find(p=>p.def.id==='district_reporter');
      if(reporter)reporter.actor.facing=speaker.x>16?1:-1;
    }else{
      const interview=!state.sealed;
      if(interview){
        const pix=place('pix',cast.get('pix'),point(16,4),false);
        if(node.who==='pix')speaker=pix;
      }
      if(roles.movemo){
        const linda=place('linda',cast.get('linda'),point(17,8),true,entry,680);
        if(node.who==='linda')speaker=linda;
      }
      if(bench.has(node.who))speaker=point(12,2);
    }
    for(const [index,pid] of observers.entries()){
      if(!pid)continue;
      const seat=(district?gallery:GALLERY_SEATS)[index];
      const actor=place('watch-'+index,position(pid,{robotButler:true}),point(seat.x,seat.y-1),true);
      if(!actor.walking){actor.y=seat.y;actor.activity='sitting';}
    }
    const rect=element.getBoundingClientRect();
    anchor=gridToScreen(speaker.x,speaker.y);
    view.trialFrame={rect,anchor,focus};
    // Render one copy of each participant. No player path or position is written.
    const role=scene.session.startsWith('private-')?ids[0]:scene.role;
    const local=staged.find(p=>p.actor===people.get(role==='watch'?'watch-'+observers.indexOf(me):role)?.actor);
    const remaining=npcs.filter(p=>p.def.talk!=='mars_justice');
    return {player:local?.actor||player,npcs:remaining.concat(staged.filter(p=>p!==local)),remotes:remotes.filter(r=>!excluded.has(r.pid))};
  }
  return {frame,clear,skip:()=>{skip=true;},focus:()=>focus=!focus,get focused(){return focus;},
    get judge(){return judge;},get witness(){return witness;}};
}
