import { state, hasUpgrade } from '../state.js';
import { openCollectibles } from './collectibles.js';
import { openWardrobe } from './wardrobe.js';
import { caseRules } from '../data/collections.js';
import { ALL_MAIL_SCENARIOS } from '../data/mail.js';
import { practicePack, packIdForSourceType } from '../data/practice-packs.js';
import { FIRM_FLOORS, firmFloor } from '../data/firm.js';
import { FLOORS_WIDGET } from '../world/east.js';
import { marketPrices } from '../world/prices.js';
import { CAMPUS } from '../data/campus.js';
import { FISH, REDACRE_PRICE } from '../dome-life.js';
import { legalQuants } from './legalquants.js';
import { createClinic } from './clinic.js';
import { fishAtPond } from './fishing.js';
import { judgeTerminal, productionSchedule } from './chambers.js';
import { registryDesk } from './registry.js';
import { openNotebook } from './notes.js';
import { now } from '../clock.js';

export function domeActivities(api){
  const {act,go,online,sound,notify,openPanel,close,stand}=api;
  const session=new Map(), sessionNotes=new Map();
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
  const lq=legalQuants(ui);
  function currentSession(){
    if(sessionRun===state.runId)return;
    sessionRun=state.runId;
    session.clear();
    sessionNotes.clear();
  }
  function notes(questionId){
    currentSession();
    openNotebook(ui, state, sessionNotes, { reports, practice: api.practice, review, questionId });
  }
  function reports(){
    currentSession();
    const box=page('Law Library','OAK STACKS  /  PRIVATE STUDY','My Library','Practice here is free. Only a correct scored reply clears an open question.');
    button(box,'My Notes',notes,'primary');
    button(box,'My library report · '+state.missed.length+' open',()=>report(false),'primary');
    button(box,'Session practice · '+session.size,()=>report(true));
    button(box,'Class notes · The missing mugs',()=>clinic.class());
    button(box,'Press notes · Career paths',()=>clinic.headlines());
  }
  function treatise(){
    const box=page('Law Library','OAK STACKS  /  REFERENCE','Treatises');
    if(hasUpgrade('subscription'))button(box,'Unlocked treatises · Browse volumes',api.research);
    else card(box,'Treatises · Locked','Buy the 250-gold subscription in Office Upgrades for desk research and Riley’s hints. Public rule search here stays free.');
    button(box,'Search Rules',api.publicRules);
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
    button(box,'Back to My Library',reports);
  }
  function review(entry,s,temporary,filter){
    const box=page('Law Library','PRIVATE PRACTICE  /  NO SCORE',s.subject,s.body);
    if(s.studyOnly)add(box,'p','Ungraded · Pending independent legal review');
    card(box,'Your last reply',s.choices[entry.choiceIndex]?.text||'Retired choice');
    const answers=add(box,'div');
    const reveal=async choice=>{
      answers.replaceChildren();
      if(choice)card(answers,choice.grade==='correct'?'That’s right':'Look again',choice.why||choice.text);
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
    button(box,'My Notes',()=>notes(s.id));
    button(box,'Back to report',()=>report(temporary,filter));
  }
  function remember(s,choiceIndex){
    currentSession();
    const prior=sessionNotes.get(s.id);
    const open=s.choices[choiceIndex].grade!=='correct';
    const at=now();
    const entry={s,choiceIndex,at,firstAt:prior?.firstAt??at,open,attempts:(prior?.attempts||0)+1,misses:(prior?.misses||0)+Number(open)};
    sessionNotes.set(s.id,entry);
    if(open)session.set(s.id,{s,entry});
    else session.delete(s.id);
  }
  function guide(box){
    const list=add(box,'details');add(list,'summary','Field guide · '+Object.keys(state.fishing.best).length+' of 3');
    for(const [id,[name,oddity]] of Object.entries(FISH)){
      const size=state.fishing.best[id];
      card(list,name,size?'Best · '+size+' cm. '+oddity:'Still in the pond');
    }
  }
  function fish(){
    if(!state.fishing.rod){
      const box=page('Tudor Pond','CATCH & RELEASE','Bring a rod','Visit the Shipping Depot east of the Data Center.');
      button(box,'Get a rod · 75 gold',()=>go('depot'));return;
    }
    fishAtPond(ui,guide);
  }
  function lift(){
    const box=page('Widget, Inc.','ELEVATOR  /  FLOOR '+(FLOORS_WIDGET.indexOf(state.zone)+1),'Choose a floor');
    for(const id of FLOORS_WIDGET.slice().reverse()){
      const [,name,desc]=CAMPUS[id];
      const b=button(box,id==='widget'?desc:name+' · '+desc,()=>go(id,null,true));
      b.dataset.lift=id;
      if(state.zone===id){b.textContent+=' · Here';b.disabled=true;}
    }
  }
  function firmElevator(){
    const current=firmFloor(state.zone);
    if(!current)return;
    const box=page('Hardsell & Firestone','Elevator   /   Floor '+current.number,'Choose a floor');
    box.classList.add('firm-lift');
    for(const floor of FIRM_FLOORS.slice().reverse()){
      const b=button(box,null,()=>go(floor.id,floor.landing,true));
      b.dataset.lift=floor.id;
      add(b,'span',floor.number,'lift-number');
      const label=add(b,'span',floor.name);
      add(label,'span',floor.detail,'lift-detail');
      if(floor===current){
        b.disabled=true;
        b.setAttribute('aria-current','location');
        add(b,'small','Here');
      }
    }
  }
  function redacre(){
    const owned=state.redacreDay!=null;
    const gold=n=>Math.floor(n).toLocaleString('en-US')+' gold';
    const box=page(owned?'Beach Front Villas':'Redacre','Judicial Dome  /  Land Registry',owned?'Deed of ownership':'Land for sale');
    const deed=add(box,'article',null,'redacre-deed');
    add(deed,'small','State Bar district  ·  East shore');
    add(deed,'h4',owned?'Beach Front Villas at Redacre':'Redacre');
    add(deed,'p','The parcel between the State Bar of Mars and the beach.');
    add(deed,'strong',owned?'Registered to '+state.name:'Asking price · '+gold(REDACRE_PRICE));
    if(owned){
      add(deed,'p','Recorded on Sol '+state.redacreDay+'   ·   '+gold(REDACRE_PRICE));
      if (hasUpgrade('mansion')) {
        button(box,'Enter Beach Front Villas',api.mansion,'primary');
        add(box,'p','Choose Pool room to swim, or read at the desk in your suite. Online guests can ring your Tudor bell.');
      } else add(box,'p','Build your suite and pool room for 25,000 gold at Shipping Depot → Collectibles.');
      add(box,'p','Your deed appears in your professional record. Select the Beach Front Villas sign to view it again.');
    }else{
      const short=REDACRE_PRICE-state.gold;
      add(box,'p','You have '+gold(state.gold)+'. '+(short>0?'You need '+gold(Math.ceil(short))+' more to buy this parcel.':
        'You’ll have '+gold(state.gold-REDACRE_PRICE)+' left after the purchase.'));
      const purchase=button(box,'Buy Redacre for '+gold(REDACRE_PRICE),async()=>{
        const {result}=await act({type:'buy_redacre'});
        if(result.cost)sound('coin');
        if(box.isConnected&&!box.closest('.hidden'))redacre();
      },'primary');
      purchase.disabled=short>0;
    }
    button(box,owned?'Close deed':'Walk away',close);
  }
  function market(){
    const box=page('Martian Stock Exchange','SIMULATED QUOTES  /  NO TRADING','Metals on Mars','A still snapshot of the board. Prices are fictional.');
    for(const row of marketPrices(matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now()/1000))
      card(box,row.name,(row.up?'▲  ':'▼  ')+row.value+' MCr');
  }
  const actions={collectibles:()=>openCollectibles(ui),wishlist:()=>openCollectibles(ui,'Wishlist'),...clinic,...lq.actions,redacre,create_judge:()=>judgeTerminal(ui),
    production_schedule:()=>productionSchedule(ui),reports,notes,treatise,owned:()=>openCollectibles(ui,'Owned'),ties:()=>openWardrobe(ui,'ties'),wardrobe:()=>openWardrobe(ui),accessories:()=>openWardrobe(ui,'shop'),hat_rack:()=>openWardrobe(ui,'hats'),fish:()=>fish(),widget_lift:lift,firm_lift:firmElevator,market,registry:()=>registryDesk(ui),visitor_ledger:()=>registryDesk(ui,true)};
  return {cleanup,remember,actions,guide,founder:lq.founder};
}
