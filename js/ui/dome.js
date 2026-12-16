import { state, hasUpgrade } from '../state.js';
import { openCollectibles, petButtons } from './collectibles.js';
import { cuts, fabrics, colors, neckwear } from '../data/neckwear.js';
import { mountAppearanceEditor } from './appearance.js';
import { outfitWith, cosmeticLock } from '../apprenticeship.js';
import { COSMETICS } from '../data/apprenticeship.js';
import { appearanceLook } from '../data/appearance.js';
import { Actor } from '../entities/actor.js';
import { caseRules } from '../data/collections.js';
import { ALL_MAIL_SCENARIOS } from '../data/mail.js';
import { practicePack, packIdForSourceType } from '../data/practice-packs.js';
import { FLOORS_WIDGET } from '../world/east.js';
import { marketPrices } from '../world/prices.js';
import { CAMPUS } from '../data/campus.js';
import { FISH, REDACRE_PRICE } from '../dome-life.js';
import { legalQuants } from './legalquants.js';
import { createClinic } from './clinic.js';
import { fishAtPond } from './fishing.js';
import { judgeTerminal, productionSchedule } from './chambers.js';
import { registryDesk } from './registry.js';

export function domeActivities(api){
  const {act,go,online,refresh,notify,sound,openPanel,close,stand}=api;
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
  function notes(){
    currentSession();
    const box=page('Law Library','PRIVATE STUDY  /  RULES & PRINCIPLES','My Notes',
      'Each missed reply adds its rule and explanation here. Saved notes stay after you get the question right. Ungraded notes last for this session.');
    const byId=new Map(ALL_MAIL_SCENARIOS.map(s=>[s.id,s]));
    const groups=new Map();
    for(const s of [...state.noteIds.map(id=>byId.get(id)),...sessionNotes.values()].reverse()){
      if(!s)continue;
      const area=s.jurisdiction||practicePack(packIdForSourceType(s.sourceType)).label;
      const title=area+' · '+s.rule+(s.studyOnly?' · Ungraded, this session':'');
      if(!groups.has(title))groups.set(title,[]);
      groups.get(title).push(s);
    }
    if(groups.size){
      const search=add(box,'input');
      search.type='search';search.placeholder='Search rules, topics or jurisdictions';
      search.setAttribute('aria-label',search.placeholder);
      const count=add(box,'p');count.setAttribute('role','status');
      const rows=[];
      for(const [title,cases] of groups){
        const row=card(box,title);
        for(const s of cases){
          add(row,'p',s.explanation||s.choices.find(c=>c.grade==='correct')?.why);
          const context=add(row,'details');
          add(context,'summary',s.subject);
          add(context,'p',s.body);
          if(s.sourceUrl)link(row,'Cited source ↗',s.sourceUrl);
        }
        const seen=new Set();
        for(const {shelf,rule} of cases.flatMap(s=>caseRules(s))){
          const key=shelf.citation+' '+rule.number+' · '+rule.title;
          if(seen.has(key))continue;
          seen.add(key);
          const source=add(row,'details');
          add(source,'summary',key);add(source,'p',shelf.snapshot);add(source,'p',rule.text);
        }
        rows.push([row,row.textContent.toLowerCase()]);
      }
      search.oninput=()=>{
        let n=0;
        for(const [row,text] of rows){
          row.hidden=!text.includes(search.value.trim().toLowerCase());
          if(!row.hidden)n++;
        }
        count.textContent=n+(n===1?' principle':' principles');
      };
      search.oninput();
    }else card(box,'No notes yet','Your first missed BarMail question will start this notebook.');
    button(box,'Back to My Library',reports);
  }
  function reports(){
    currentSession();
    const box=page('Law Library','OAK STACKS  /  PRIVATE STUDY','My Library','Practice here is free. Only a correct scored reply clears an open question.');
    button(box,'My Notes',notes,'primary');
    button(box,'My library report · '+state.missed.length+' open',()=>report(false),'primary');
    button(box,'Session practice · '+session.size,()=>report(true));
    button(box,'Class notes · The missing mugs',()=>clinic.class());
    button(box,'Press notes · Order 7',()=>clinic.headlines());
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
    currentSession();
    if(s.choices[choiceIndex].grade!=='correct')sessionNotes.set(s.id,s);
    if(s.choices[choiceIndex].grade==='correct')session.delete(s.id);
    else session.set(s.id,{s,entry:{choiceIndex,at:Date.now()}});
  }
  function outfits(shop=false,hats=false){
    if(state.guestVisit||!(state.zone==='tailor'||(!shop&&state.zone==='apartment')))return notify('Use your own wardrobe or visit Hem.');
    const box=page(shop?'Hem’s · Tailor':'Wardrobe',shop?state.gold+' GOLD':'OWNED & EARNED',
      shop?(hats==='ties'?'Tie shop':hats?'Hat rack':'Accessories and formalwear'):'Dress for the day',
      shop?'Try anything on for free. Confirm a price to keep a piece, then choose Wear now.':'Free changes. Visit Hem to buy new clothing.');
    if(state.zone==='tailor'){
      const tabs=add(box,'nav',null,'npc-actions');
      for(const [label,mode] of [['Shop',false],['Tie shop','ties'],['Hats',true],['Wardrobe',null]])button(tabs,label,()=>outfits(mode!==null,mode));
    }
    const owned=state.apprenticeship.cosmetics, worn=state.apprenticeship.equipped;
    const pieces=COSMETICS.filter(item=>!shop?owned.includes(item.id):!item.hidden&&item.price&&item.slot!=='board'&&item.look.cut==null&&(!hats||item.slot==='head'));
    if(!shop && state.pet && hasUpgrade('pet-suit')) {
      const controls=card(box,'Pet attorney outfit · '+state.pet.name);
      petButtons(ui,add(controls,'div',null,'collect-actions'),async action=>{
        await act(action);refresh();outfits();
      });
    }
    const rack=add(box,'div',null,'dome-grid');
    function portrait(row,base,equipped){
      const canvas=add(row,'canvas');canvas.width=132;canvas.height=187;
      const ctx=canvas.getContext('2d');ctx.translate(66,177);
      const actor=new Actor(0,0,appearanceLook(base,equipped));
      actor.riding=!!(actor.look.broom || actor.look.sunsetBoard);
      const scale=Math.min(actor.riding ? 1.71 : 1.9, 172 / actor.height, actor.flying ? 1.46 : 1.9);
      ctx.scale(scale,scale);
      actor.draw(ctx,0,0,0,true);
    }
    if(!shop){
      if(state.legacySuit)button(box,'Restore pre-update look',async()=>{await act({type:'legacy_suit'});refresh();outfits();});
      const detail=add(box,'details');
      add(detail,'summary','Appearance · Face and facial hair');
      detail.ontoggle=()=>{
        if(!detail.open||detail.querySelector('canvas'))return;
        mountAppearanceEditor(add(detail,'div'),{prefix:'wardrobe',mode:'wardrobe',read:()=>state,equipped:()=>state.apprenticeship.equipped,
          onChange:async(key,value)=>{await act({type:'set_appearance',key,value});refresh();}});
      };
      if(!pieces.length&&!state.outfits.length)card(box,'Your wardrobe is empty','The Tailor keeps a receipt for every new suit.');
      state.outfits.forEach((suit,index)=>{
        const row=card(rack,'Suit '+(index+1)+' · '+suit.outfit);
        portrait(row,{...state,...suit},[]);
        button(row,'Wear suit',async()=>{await act({type:'wear_suit',index});refresh();outfits();});
      });
    }
    if(shop && hats==='ties'){
      const nav=add(box,'nav',null,'npc-actions');
      box.insertBefore(nav,rack);
      const design=[cuts,fabrics,colors].map((list,i)=>{
        const label=add(nav,'label',['Shape ','Pattern ','Color '][i]);
        const select=add(label,'select');
        for(const [n,value] of list.entries())select.append(new Option(value,String(n)));
        select.onchange=display;
        return select;
      });
      function display(){
        rack.replaceChildren();
        const [cut,pattern,color]=design.map(s=>Number(s.value));
        piece(neckwear[40*cut+10*pattern+color]);
      }
      display();return;
    }
    for(const item of pieces)piece(item);
    function piece(item){
      const bought=state.apprenticeship.cosmetics.includes(item.id),on=state.apprenticeship.equipped.includes(item.id);
      const row=card(rack,item.label);
      portrait(row,state,outfitWith(worn,item));
      if (item.slot === 'board') add(row,'p',item.look.broom ? item.note : 'Select this deck to ride it outdoors.');
      if(shop)add(row,'p',item.note);
      if(hats && bought)add(row,'strong',on?'Wearing':'Owned');
      const lock=!bought&&cosmeticLock(state,item);
      if(lock)add(row,'small',lock);
      const b=button(row,bought?(on?'Put away':'Wear now'):'Buy · '+item.price+' gold',async()=>{
        if(!bought && b.dataset.confirm!=='yes'){
          b.textContent='Confirm · '+item.price+' gold';b.dataset.confirm='yes';
          const cancel=button(row,'Cancel',()=>{b.dataset.confirm='';b.textContent='Buy · '+item.price+' gold';cancel.remove();});
          return;
        }
        await act({type:bought?'apprenticeship_equip':'apprenticeship_buy_cosmetic',id:item.id,worn:!on,wear:false});
        refresh();
        if(!bought){
          sound('coin');
          if(!box.isConnected)return;
          box.querySelector('small').textContent=state.gold+' GOLD';
          row.remove();piece(item);return;
        }
        outfits(shop,hats);
      });
      b.disabled=!!lock||(!bought&&state.gold<item.price);
    }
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
  function redacre(){
    const owned=state.redacreDay!=null;
    const gold=n=>Math.floor(n).toLocaleString('en-US')+' gold';
    const box=page('Redacre','Judicial Dome  /  Land Registry',owned?'Deed of ownership':'Land for sale');
    const deed=add(box,'article',null,'redacre-deed');
    add(deed,'small','State Bar district  ·  East shore');
    add(deed,'h4','Redacre');
    add(deed,'p','The parcel between the State Bar of Mars and the beach.');
    add(deed,'strong',owned?'Registered to '+state.name:'Asking price · '+gold(REDACRE_PRICE));
    if(owned){
      add(deed,'p','Recorded on Sol '+state.redacreDay+'   ·   '+gold(REDACRE_PRICE));
      if (hasUpgrade('mansion')) {
        button(box,'Enter Redacre Luxury Mansion',api.mansion,'primary');
        add(box,'p','Walk into the pool to swim or open the private library. Online guests can ring your Tudor bell while you host at Redacre.');
      } else add(box,'p','Order a mansion from Shipping Depot → Collectibles for 25,000 gold.');
      add(box,'p','Your deed appears in your professional record. Select the Redacre sign to view it again.');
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
    production_schedule:()=>productionSchedule(ui),reports,notes,treatise,owned:()=>openCollectibles(ui,'Owned'),ties:()=>outfits(true,'ties'),wardrobe:()=>outfits(),accessories:()=>outfits(true),hat_rack:()=>outfits(true,true),fish:()=>fish(),widget_lift:lift,market,registry:()=>registryDesk(ui)};
  return {cleanup,remember,actions,guide,founder:lq.founder};
}
