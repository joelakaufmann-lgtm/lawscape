import { state } from '../state.js';
import { COLLECTIBLES, collectible, goalsFor, ownsCollectible } from '../data/collectibles.js';
import { appearanceLook } from '../data/appearance.js';
import { outfitWith } from '../apprenticeship.js';
import { Actor } from '../entities/actor.js';
import { drawPet, drawRobotButler } from '../entities/robots.js';
import { neon, aquarium, mansionModel, diploma } from '../world/luxury.js';

const number = n => Math.floor(n).toLocaleString('en-US');
const ready = goals => goals.every(g => g.value >= g.target);

function renderGoals(parent, goals) {
  for (const {label,value,target} of goals) {
    const group = document.createElement('div');
    group.className='wish-meter';
    const done = value >= target;
    const caption = label+' · '+number(Math.min(value,target))+' / '+number(target);
    group.textContent = target === 1 ? (done?'✓ ':'')+label : caption;
    if (done) group.classList.add('met');
    if (target > 1) {
      const meter=document.createElement('progress');
      meter.max=target;
      meter.value=Math.min(value,target);
      meter.setAttribute('aria-label',caption);
      group.append(meter);
    }
    parent.append(group);
  }
}

// A compact summary stays above the inbox. Prioritize the pack just answered.
// Additional goals expand in place without navigating away from the question.
export function renderWishes(parent, pack = null, unlocked = []) {
  const wishes = state.wishlist.map(collectible).filter(Boolean);
  const earned = unlocked.map(collectible).filter(Boolean);
  if (!wishes.length && !earned.length) return;
  const strip = document.createElement('section');
  strip.className='mail-wishes';
  for (const item of earned) {
    const line=document.createElement('strong');
    line.textContent='Earned · '+item.label+' · Wear at home or at Hem’s';
    strip.append(line);
  }
  if (pack) wishes.sort((a,b)=>Number(b.unlock?.pack===pack)-Number(a.unlock?.pack===pack));
  let more;
  wishes.forEach((item,index)=>{
    if (index===1) {
      more=document.createElement('details');
      const label=document.createElement('summary');
      label.textContent='Show '+(wishes.length-1)+' more on your wishlist';
      more.append(label);strip.append(more);
    }
    const row=document.createElement('div');
    const title=document.createElement('strong');
    const goals=goalsFor(state,item);
    title.textContent=(ready(goals)?(item.look&&item.slot!=='board'?'Ready at Hem’s · ':'Ready at the Depot · '):'Wishlist · ')+item.label;
    row.append(title);renderGoals(row,goals);
    (more || strip).append(row);
  });
  parent.append(strip);
}

function preview(canvas, item) {
  canvas.width=560;canvas.height=222;
  const ctx=canvas.getContext('2d');
  ctx.translate(280,111);ctx.scale(2,2);
  if (item.look) {
    const layers=outfitWith(state.apprenticeship.equipped,item);
    const actor=new Actor(0,0,appearanceLook(state,layers));
    actor.riding=item.slot==='board';
    // Show the full look next to a close-up of this particular piece.
    const size = Math.min(1.02, 100 / actor.height);
    ctx.save();ctx.translate(-77,47);ctx.scale(size,size);actor.draw(ctx,0,0,0,true);ctx.restore();
    const [x,y,scale]={head:[0,-78,4.3],shades:[.5,-73,6],feet:[1,-8,5.3],
      tie:[0,-52,4.7],case:[12,-25,5],board:[0,-10,2.5]}[item.slot];
    ctx.translate(47,0);ctx.scale(scale,scale);actor.draw(ctx,-x,-y,0,true);
  } else if (item.id==='neon') {
    ctx.scale(1.75,1.75);neon(ctx,0,true);
  } else if (item.id==='degree') {
    ctx.scale(1.55,1.55);diploma(ctx,state.name);
  } else if (item.id==='aquarium') {
    ctx.scale(1.55,1.55);aquarium(ctx,0,['mud','glass','jaw']);
  } else if (item.id==='butler') {
    ctx.scale(1.12,1.12);drawRobotButler(ctx,-9,42,0,'coffee');
  } else if (item.id==='pet-suit') {
    ctx.scale(3.6,3.6);drawPet(ctx,0,10,0,{kind:state.pet?.kind||'dog',attire:state.petAttire==='suit'?'suit':'wig'});
  } else if (item.id==='mansion') {
    ctx.translate(0,6);ctx.scale(.81,.81);mansionModel(ctx);
  }
}

export function openCollectibles(ui, tab='All', focus=null, scroll=0) {
  if (state.zone !== 'depot') return;
  const {page,add,button,act,refresh,sound} = ui;
  const box=page('Shipping Depot','COLLECTIBLES & LUXURY GOODS   /   '+number(state.gold)+' GOLD',
    'The collection','Save a goal to follow it in BarMail. Correct answers count in Mixed practice and in each scored pack.');
  box.classList.add('collectibles');
  const owned=COLLECTIBLES.filter(item=>ownsCollectible(state,item));
  const views={All:COLLECTIBLES,Wishlist:state.wishlist.map(collectible).filter(Boolean),Owned:owned};
  const nav=add(box,'nav');
  nav.setAttribute('aria-label','Collection filters');
  for (const [label,list] of Object.entries(views)) {
    const b=button(nav,label+' · '+list.length,()=>openCollectibles(ui,label));
    b.setAttribute('aria-pressed',String(label===tab));
  }
  button(nav,'Shop catalog',ui.catalog);
  if(!views[tab].length) add(box,'p',tab==='Wishlist'?'Choose All, then select Add to wishlist on any item.':'Earn a practice reward or purchase an item to see it here.');
  const search=add(box,'input',null,'route-search');
  search.type='search';search.placeholder='Filter collections';search.setAttribute('aria-label',search.placeholder);
  const grid=add(box,'div',null,'collect-grid');
  search.oninput=()=>{for(const row of grid.children)row.style.display=row.innerText.toLowerCase().includes(search.value.trim().toLowerCase())?'':'none';};
  const body=box.closest('#panel-body');
  for (const item of views[tab]) {
    const row=add(grid,'article');
    row.dataset.item=item.id;
    const bought=owned.includes(item), saved=state.wishlist.includes(item.id);
    const worn=state.apprenticeship.equipped.includes(item.id);
    const goals=goalsFor(state,item);
    const canvas=add(row,'canvas');canvas.setAttribute('aria-hidden','true');
    preview(canvas,item);
    const text=add(row,'div',null,'collect-copy');
    const price=item.price?number(item.price)+' gold':'Practice reward';
    add(text,'small',bought?(worn?'Equipped':'Owned'):price);
    add(text,'h4',item.label);
    add(text,'p',item.note);
    if (!bought) renderGoals(text,goals);
    const actions=add(row,'div',null,'collect-actions');
    const run=async(action)=>{
      const {result}=await act(action);
      if (result.audit) return ui.reportPurchase({name:item.label},result);
      if (action.type==='buy_upgrade' || action.type==='apprenticeship_buy_cosmetic') {
        sound('coin');
        ui.reportPurchase({name:item.label},result);
      }
      refresh();
      if (action.type==='buy_upgrade' && item.id==='butler' && box.isConnected) return ui.openButlerName();
      if(box.isConnected&&!box.closest('.hidden'))openCollectibles(ui,tab,item.id,body.scrollTop);
    };
    if (!bought) {
      const wish=button(actions,saved?'★ Saved':'☆ Add to wishlist',()=>run({type:'wishlist',id:item.id,saved:!saved}));
      wish.setAttribute('aria-pressed',String(saved));
      wish.setAttribute('aria-label',(saved?'Remove from wishlist · ':'Add to wishlist · ')+item.label);
      if(item.look&&item.slot!=='board')button(actions,'Find Hem',()=>{ui.close();ui.guideTo('tailor');});
      else if(item.price) {
        const buy=button(actions,'Buy · '+number(item.price),()=>run({type:item.look?'apprenticeship_buy_cosmetic':'buy_upgrade',id:item.id}),'primary');
        buy.disabled=!ready(goals);
        buy.setAttribute('aria-label','Buy '+item.label+' for '+number(item.price)+' gold');
      }
    } else if(item.look&&item.slot!=='board'){
      button(actions,'Wardrobe at Hem’s',()=>{ui.close();ui.guideTo('tailor');});
    } else if(item.look) {
      button(actions,worn?'Put away':item.slot==='board'?'Select board':'Wear',()=>run({type:'apprenticeship_equip',id:item.id,worn:!worn}),'primary');
    } else if(item.id==='butler') {
      if (state.butlerName) add(text,'strong',state.butlerName);
      button(actions,state.butlerName?'Rename butler':'Name butler',ui.openButlerName);
    } else if(item.id==='pet-suit') petButtons(ui,actions,run);
    else add(actions,'strong',item.id==='mansion'?'Built at Redacre':'Delivered to The Tudor');
  }
  body.scrollTop=scroll;
  if(focus) {
    const target=grid.querySelector('[data-item="'+focus+'"] button') || nav.querySelector('[aria-pressed=true]');
    target.focus({preventScroll:true});
  }
}

export function petButtons(ui, parent, run) {
  for (const [attire,label] of [['off','Off'],['suit','Suit'],['wig','Suit + wig']]) {
    const b=ui.button(parent,label,()=>run({type:'dress_pet',attire}));
    b.setAttribute('aria-pressed',String(attire===state.petAttire));
  }
}
