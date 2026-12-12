import { state, hasUpgrade } from '../state.js';
import { COSMETICS } from '../data/apprenticeship.js';
import { appearanceLook } from '../data/appearance.js';
import { Actor } from '../entities/actor.js';
import { caseRules } from '../data/collections.js';
import { ALL_MAIL_SCENARIOS } from '../data/mail.js';
import { practicePack, packIdForSourceType } from '../data/practice-packs.js';
import { FLOORS_WIDGET } from '../world/east.js';
import { marketPrices } from '../world/prices.js';
import { CAMPUS } from '../data/campus.js';
import { FISH, ROD_COST } from '../dome-life.js';
import { createClinic } from './clinic.js';
import { registryDesk } from './registry.js';

export function domeActivities(api){
  const {act,go,online,refresh,notify,sound,openPanel,close,stand}=api;
  const session=new Map();
  let dispose=null,sessionRun=null;
  function cleanup(){dispose?.();dispose=null;}
  function add(parent,tag,text,cls){
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    parent.append(el);return el;
  }
  function button(parent,text,fn,cls=''){
    const b=add(parent,'button',text,cls);b.type='button';
    b.onclick=async()=>{
      if(b.disabled)return;
      b.disabled=true;
      try{await fn();}catch(e){notify(e.message);}
      finally{b.disabled=false;}
    };return b;
  }
  function page(title,kicker,heading,copy){
    const body=openPanel(title);body.closest('#panel-inner').classList.add('campus-panel');body.scrollTop=0;
    const panel=add(body,'section',null,'dome-page');
    add(panel,'small',kicker);add(panel,'h3',heading);
    if(copy)add(panel,'p',copy);
    return panel;
  }
  function link(parent,title,url){
    if(!url || !/^https:\/\//.test(url))return;
    const a=add(parent,'a',title);a.href=url;a.rel='noopener noreferrer';a.target='_blank';
  }
  function card(parent,heading,copy){
    const box=add(parent,'article',null,'dome-card');add(box,'strong',heading);
    if(copy) add(box,'p',copy);return box;
  }
  const ui={...api,add,button,page,card,link,onDispose:fn=>{dispose=fn;}};
  const clinic=createClinic(ui);
  function reports(){
    if(sessionRun!==state.runId)session.clear();
    const box=page('Law Library','OAK STACKS  /  PRIVATE STUDY','Treatises & reports','Practice here is free. Only a correct scored reply clears an open question.');
    button(box,'My library report · '+state.missed.length+' open',()=>report(false),'primary');
    button(box,'Session practice · '+session.size,()=>report(true));
    if(hasUpgrade('subscription'))button(box,'Unlocked treatises · Browse volumes',api.research);
    else card(box,'Treatises · Locked','Buy the 250-gold subscription in Office Upgrades for desk research and Riley’s hints. Public rule search here stays free.');
    button(box,'Public rule search',api.publicRules);
    button(box,'Class notes · The missing mugs',()=>clinic.class());
    button(box,'Press notes · Order 7',()=>clinic.headlines());
  }
  function report(temporary,filter=''){
    const items=temporary?[...session.values()]:state.missed.map(entry=>({entry,s:ALL_MAIL_SCENARIOS.find(q=>q.id===entry.id)}));
    items.sort((a,b)=>b.entry.at-a.entry.at);
    const box=page('Law Library',temporary?'THIS SESSION  /  UNGRADED':'MY LIBRARY REPORT  /  SAVED',items.length?'Questions to revisit':'You’re all caught up',temporary?'These exercises disappear when you leave this session.':'Reviewed items stay here until your next correct scored reply.');
    const group=s=>s?s.jurisdiction||practicePack(packIdForSourceType(s.sourceType)).label:'Retired';
    const select=add(box,'select');select.setAttribute('aria-label','Filter by jurisdiction');
    for(const label of ['',...new Set(items.map(i=>group(i.s)))])add(select,'option',label||'All jurisdictions').value=label;
    select.value=filter;select.onchange=()=>report(temporary,select.value);
    for(const {entry,s} of items){
      if(filter&&group(s)!==filter)continue;
      if(!s){card(box,'Retired question · '+entry.id,'This edition is no longer available.');continue;}
      const row=card(box,group(s)+' · '+(entry.reviewed?'Reviewed':'Open'),s.subject);
      button(row,'Review',()=>review(entry,s,temporary,filter));
    }
    button(box,'Back to the shelf',reports);
  }
  function review(entry,s,temporary,filter){
    const box=page('Law Library','PRIVATE PRACTICE  /  NO SCORE',s.subject,s.body);
    card(box,'Your last reply',s.choices[entry.choiceIndex]?.text||'Retired choice');
    const answers=add(box,'div');
    const reveal=async choice=>{
      answers.replaceChildren();
      if(choice)card(answers,choice.grade==='correct'?'That’s right':'Look again',choice.why);
      const key=s.choices.find(c=>c.grade==='correct');
      card(answers,'Preferred reply',key?.text);
      card(answers,s.rule,s.explanation||key?.why);
      if(s.sourceUrl)link(answers,'Open the cited source ↗',s.sourceUrl);
      const rules=caseRules(s);
      for(const {shelf,rule} of rules){
        const d=add(answers,'details');add(d,'summary',shelf.citation+' '+rule.number+' · '+rule.title);
        add(d,'p',shelf.snapshot);add(d,'p',rule.text);
      }
      if(!rules.length&&!s.sourceUrl)add(answers,'p','The source is unavailable in this edition.');
      button(answers,'Retry',()=>review(entry,s,temporary,filter));
      if(temporary)entry.reviewed=true;
      else if(!entry.reviewed)await act({type:'review_miss',id:s.id});
    };
    for(const c of s.choices)button(answers,c.text,()=>reveal(c));
    button(answers,'Reveal the key',()=>reveal());
    button(box,'Back to report',()=>report(temporary,filter));
  }
  function remember(s,choiceIndex){
    if(sessionRun!==state.runId){sessionRun=state.runId;session.clear();}
    if(s.choices[choiceIndex].grade==='correct')session.delete(s.id);
    else session.set(s.id,{s,entry:{choiceIndex,at:Date.now()}});
  }
  function outfits(shop=false){
    const box=page(shop?'Tailor':'Apartment wardrobe',shop?'ACCESSORIES  /  '+state.gold+' GOLD':'OWNED ITEMS',shop?'Try it on':'Dress for the day',shop?'Preview a look before buying. Your watch keeps time even when put away.':'Find earned pieces and character editing in your Journal.');
    const owned=state.apprenticeship.cosmetics, worn=state.apprenticeship.equipped;
    const pieces=COSMETICS.filter(item=>shop?(item.slot==='head'||item.slot==='shades'||item.id==='watch-gold')&&!item.unlock:!item.unlock&&owned.includes(item.id));
    const rack=add(box,'div',null,'dome-grid');
    function portrait(row,base,equipped){
      const canvas=add(row,'canvas');canvas.width=132;canvas.height=187;
      const ctx=canvas.getContext('2d');ctx.translate(66,177);ctx.scale(1.9,1.9);
      new Actor(0,0,appearanceLook(base,equipped)).draw(ctx,0,0,0,true);
    }
    if(!shop){
      if(!pieces.length&&!state.outfits.length)card(box,'Your wardrobe is empty','The Tailor keeps a receipt for every new suit.');
      state.outfits.forEach((suit,index)=>{
        const row=card(rack,'Suit '+(index+1)+' · '+suit.outfit);
        portrait(row,{...state,...suit},[]);
        button(row,'Wear suit',async()=>{await act({type:'wear_suit',index});refresh();outfits();});
      });
    }
    for(const item of pieces){
      const bought=owned.includes(item.id),on=worn.includes(item.id);
      const row=card(rack,item.label);
      const preview=worn.filter(id=>!item.slot||COSMETICS.find(x=>x.id===id)?.slot!==item.slot);
      portrait(row,state,[...preview,item.id]);
      if(shop)add(row,'p',item.note);
      const b=button(row,bought?(on?'Put away':'Wear'):'Buy · '+item.price+' gold',async()=>{
        await act({type:bought?'apprenticeship_equip':'apprenticeship_buy_cosmetic',id:item.id,worn:!on});
        refresh();outfits(shop);
      });
      b.disabled=!bought&&state.gold<item.price;
    }
  }
  function guide(box){
    const list=add(box,'details');add(list,'summary','Field guide · '+Object.keys(state.fishing.best).length+' of 3');
    for(const [id,[name,oddity]] of Object.entries(FISH)){
      const size=state.fishing.best[id];
      card(list,name,size?'Best · '+size+' cm. '+oddity:'Still in the pond');
    }
  }
  function gear(){
    const box=page('Shipping Depot','OUTDOOR GEAR','Tudor Pond fishing rod','A light graphite rod for the pond across from The Tudor. Catch and release. No bait or fees.');
    if(!state.fishing.rod){
      const b=button(box,'Buy rod · '+ROD_COST+' gold',async()=>{await act({type:'buy_rod'});gear();},'primary');
      if((b.disabled=state.gold<ROD_COST))add(box,'p','You need '+(ROD_COST-state.gold)+' more gold.');
    }else button(box,'Rod owned · Visit the pond',()=>go('street',{x:10,y:14}));
    guide(box);
  }
  function fish(result=null,wide=false){
    const box=page('Tudor Pond','CATCH & RELEASE  /  TIME PAUSED','One last cast','Wait through the ripples. Reel on the full dip with a tap, Space or Enter.');
    if(!state.fishing.rod){button(box,'Get a rod at Shipping Depot · 75 gold',()=>go('depot'));return;}
    const scene=add(box,'div',null,'pond-scene');
    const bobber=add(scene,'span',null,'pond-float');
    const cue=add(box,'strong',null,'bite-cue');cue.setAttribute('role','status');
    if(result?.caught){
      const [name,oddity]=FISH[result.kind];
      cue.textContent=name+' · '+result.size+' cm'+(result.best?' · New best!':'');
      add(box,'p',oddity+' Released back into the pond.');
      const fish=add(scene,'span',null,'pond-fish '+result.kind);
      for(let i=0;i<(result.kind==='mud'?3:1);i++)add(fish,'i');
      if(result.kind==='jaw'){sound('click');setTimeout(()=>sound('click'),200);}
    }else if(result)cue.textContent=result.early?'Just a ripple. Try waiting a little longer.':'It slipped away. Try the wider window.';
    const label=add(box,'label',null,'assist');const assist=add(label,'input');assist.type='checkbox';assist.checked=wide;label.append(' Wider timing window · 4.2 seconds');
    let cast=null,dip,end,live=true,reeling=false;
    function clear(){clearTimeout(dip);clearTimeout(end);}
    function release(id){if(id)act({type:'cancel_cast',id}).catch(()=>{});}
    async function reel(){
      if(!cast||!live||reeling)return;
      reeling=true;clear();
      try{
        const {result}=await act({type:'reel',id:cast.id});
        if(live)fish(result,assist.checked);
      }catch{if(live)fish(null,assist.checked);}
    }
    const b=button(box,'Cast',async()=>{
      if(cast)return reel();
      assist.disabled=true;
      const envelope=await act({type:'cast',assist:assist.checked});
      if(!live){release(envelope.result.id);return;}
      cast=envelope.result;
      b.textContent='Reel';bobber.classList.add('cast');cue.textContent='Ripples … wait for the dip.';
      dip=setTimeout(()=>{
        bobber.classList.add('dip');cue.textContent='Full dip! Reel now!';sound('mail');
        end=setTimeout(()=>{if(live)fish({caught:false},assist.checked);},cast.windowMs);
      },cast.bite);
    },'primary');
    const key=e=>{
      if(cast&&[' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();reel();}
    };
    window.addEventListener('keydown',key,true);
    dispose=()=>{live=false;clear();window.removeEventListener('keydown',key,true);if(!reeling)release(cast?.id);};
    guide(box);b.focus({preventScroll:true});
  }
  function lift(){
    const box=page('Widget, Inc.','ELEVATOR  /  FLOOR '+(FLOORS_WIDGET.indexOf(state.zone)+1),'Choose a floor');
    for(const id of FLOORS_WIDGET.slice().reverse()){
      const [,name,desc]=CAMPUS[id];
      const b=button(box,id==='widget'?desc:name+' · '+desc,()=>go(id));
      if(state.zone===id){b.textContent+=' · Here';b.disabled=true;}
    }
  }
  function market(){
    const box=page('Martian Stock Exchange','SIMULATED QUOTES  /  NO TRADING','Metals on Mars','A still snapshot of the board. Prices are fictional.');
    for(const row of marketPrices(matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now()/1000))
      card(box,row.name,(row.up?'▲  ':'▼  ')+row.value+' MCr');
  }
  const actions={...clinic,reports,wardrobe:()=>outfits(),accessories:()=>outfits(true),gear,fish:()=>fish(),widget_lift:lift,market,registry:()=>registryDesk(ui)};
  return {cleanup,remember,actions,guide};
}
