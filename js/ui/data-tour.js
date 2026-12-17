import { findPath } from '../engine/pathfind.js';
import { DC_TOUR } from '../data/datacenter.js';
import { readSpeech, endNarration } from '../audio/voice.js';
import { showDialogue, dialogueOpen } from './dialogue.js';

export const MARA_VOICE={key:'mara_calder',gender:'female',castSlot:3,robot:true,rate:.96,pitch:.93,pauseMs:160};

// A second conversation can interrupt the return walk. Resume it after
// the visitor has finished talking, including a detour to the manifest.
export function updateGuide({def,actor},dt,player,zone,isWalkable){
  if(!actor.walking && (actor.x!==def.x||actor.y!==def.y) && !player.walking && !dialogueOpen()){
    const path=findPath(isWalkable,zone.w,zone.h,actor.tileX,actor.tileY,def.x,def.y);
    actor.setPath(path?.length?path:[{x:def.x,y:def.y}],()=>{actor.facing=def.facing;});
  }
  actor.update(dt);
}

// The guide is local to this visitor. walkTo sends the visitor's ordinary
// path to the firm, without broadcasting narration to the other attorneys.
export function tourDataCenter({npc,zone,player,walkTo,isWalkable,toast}) {
  const {actor,def}=npc;
  const route=(who,x,y)=>findPath(isWalkable,zone.w,zone.h,who.tileX,who.tileY,x,y);
  function caption(i,text,choices,onClose){
    showDialogue({name:def.name,text,choices,onClose});
    const controls=document.getElementById('dialogue-choices');
    const stop=document.createElement('strong');
    stop.className='tour-stop';
    stop.textContent=(i+1)+' / '+DC_TOUR.length+'   ·   '+DC_TOUR[i].title;
    controls.prepend(stop);
    controls.querySelector('button').focus({preventScroll:true});
  }
  function explain(i,replay=false){
    const {text}=DC_TOUR[i],last=i===DC_TOUR.length-1;
    actor.stop();
    actor.facing=player.x-player.y>actor.x-actor.y?1:-1;
    player.facing=-actor.facing;
    const next=last?{label:'Finish tour'}:{label:'Next stop',fn:()=>visit(i+1)};
    caption(i,text,[next,{label:'Hear Mara again',fn:()=>explain(i,true)},...(last?[]:[{label:'End tour'}])],endNarration);
    if(!readSpeech(text,MARA_VOICE,{explicitPlayback:true,narration:true}) && replay)
      toast('Check Character voices and Mute in Settings, or read Mara’s captions.');
  }
  function visit(i){
    const {guide,guest}=DC_TOUR[i];
    const lead=route(actor,...guide),follow=route(player,...guest);
    if(!lead||!follow){toast('The aisle is blocked. Ask Mara to restart the tour.');return;}
    if(!lead.length&&!follow.length)return explain(i);
    // Changing rooms, clicking elsewhere and Escape all dismiss this same
    // dialogue. Clear both arrival callbacks so a canceled stop cannot reopen.
    let moving=true;
    function arrive(){
      if(!moving||actor.walking||player.walking)return;
      moving=false;
      explain(i);
    }
    caption(i,'Follow me to the '+DC_TOUR[i].title.toLowerCase()+'.',[{label:'End tour'}],()=>{
      if(!moving)return;
      moving=false;
      if(follow.length)walkTo([{x:player.tileX,y:player.tileY}]);
      actor.stop();
    });
    actor.setPath(lead,arrive);
    if(follow.length)walkTo(follow,arrive);
  }
  visit(0);
}
