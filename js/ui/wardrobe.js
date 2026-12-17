import { state, hasUpgrade } from '../state.js';
import { cuts, fabrics, colors, inks, neckwear, tieDesign } from '../data/neckwear.js';
import { CLOTHING, appearanceLook } from '../data/appearance.js';
import { COSMETICS } from '../data/apprenticeship.js';
import { collectible } from '../data/collectibles.js';
import { outfitWith, cosmeticLock } from '../apprenticeship.js';
import { Actor } from '../entities/actor.js';
import { silk } from '../entities/regalia.js';
import { drawPet } from '../entities/robots.js';
import { petButtons } from './collectibles.js';
import { mountAppearanceEditor } from './appearance.js';

export function wardrobePieces(player,section){
  if(player.guestVisit)return [];
  if(section==='wardrobe'&&['apartment','tailor'].includes(player.zone))
    return COSMETICS.filter(item=>player.apprenticeship.cosmetics.includes(item.id));
  if(player.zone!=='tailor')return [];
  if(section==='ties')return neckwear;
  return COSMETICS.filter(item=>!item.hidden&&item.price&&item.slot!=='board'&&item.look.cut==null&&
    (section==='hats'?item.slot==='head':section==='shop'&&item.slot!=='head'));
}

function portrait(row,base,equipped){
  const canvas=document.createElement('canvas');
  canvas.width=264;canvas.height=374;canvas.setAttribute('aria-hidden','true');
  row.append(canvas);
  const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.translate(66,177);
  const actor=new Actor(0,0,appearanceLook(base,equipped));
  actor.riding=!!(actor.look.broom || actor.look.sunsetBoard);
  const scale=Math.min(actor.riding ? 1.71 : 1.9, 172 / actor.height, actor.flying ? 1.46 : 1.9);
  ctx.scale(scale,scale);
  actor.draw(ctx,0,0,0,true);
}

// Reuse the on-character silk renderer, enlarged so players can see the weave.
function tieDesigner(ui,box,show){
  const worn=neckwear.find(item=>state.apprenticeship.equipped.includes(item.id));
  const design=worn?[worn.look.cut,worn.look.fabric,inks.indexOf(worn.look.tie)]:[0,0,0];
  const controls=ui.add(box,'div',null,'tie-controls');
  const groups=[cuts,fabrics,colors].map((names,field)=>{
    const group=ui.add(controls,'fieldset');
    ui.add(group,'legend',['Cut','Weave','Color'][field]);
    const options=ui.add(group,'div');
    return names.map((name,index)=>{
      const b=ui.add(options,'button',name);
      b.type='button';
      b.onclick=()=>{design[field]=index;render();};
      if(field===0){
        const canvas=ui.add(b,'canvas');
        canvas.width=112;canvas.height=112;
        canvas.setAttribute('aria-hidden','true');
        b.prepend(canvas);
      }else if(field===2){
        b.title=name;b.setAttribute('aria-label',name);
        b.style.setProperty('--ink',inks[index]);
      }else b.dataset.weave=index;
      return b;
    });
  });
  function render(){
    const item=tieDesign(...design);
    groups.forEach((options,field)=>options.forEach((b,index)=>{
      b.setAttribute('aria-pressed',String(index===design[field]));
      if(field!==0)return;
      const ctx=b.querySelector('canvas').getContext('2d');
      ctx.clearRect(0,0,112,112);ctx.save();
      ctx.translate(56,56);
      const zoom=index===2?9:6;
      ctx.scale(zoom,zoom);ctx.translate(0,index===2?56.5:50);
      silk(ctx,{...item.look,cut:index});ctx.restore();
    }));
    controls.style.setProperty('--ink',item.look.tie);
    show(item);
  }
  render();
}

export function openWardrobe(ui,section='wardrobe'){
  const {act,refresh,add,card,button,page}=ui;
  const shop=section!=='wardrobe';
  if(state.guestVisit||!(state.zone==='tailor'||((!shop||section==='mirror')&&state.zone==='apartment')))return ui.notify('Use your own wardrobe or visit Hem.');
  if(section==='mirror'){
    const mirror=ui.openPanel('Dressing mirror');
    const draft={...state};
    const editor=mountAppearanceEditor(mirror,{prefix:'mirror',mode:'wardrobe',read:()=>draft,equipped:()=>state.apprenticeship.equipped,
      onChange:async(key,value)=>{
        draft[key]=value;
        try{await act({type:'set_appearance',key,value});refresh();}
        catch{draft[key]=state[key];editor.draw(performance.now());}
      }});
    ui.onDispose(editor.destroy);
    return;
  }
  const headings={ties:'Tie shop',hats:'Hat rack',shop:'Accessories and formalwear',wardrobe:'Dress for the day'};
  const box=page(shop?'Hem’s · Tailor':'Wardrobe',shop?state.gold+' GOLD':'OWNED & EARNED',headings[section],
    section==='ties'?'Choose a cut, weave and color. Try on any design for free.':
      shop?'Confirm a price to keep a piece, then choose Wear now.':'Wear anything here for free. Hem sells new clothes at the Tailor.');
  const tabs=add(box,'nav',null,'npc-actions tailor-tabs');
  if(state.zone==='tailor'){
    for(const [label,id] of [['Shop','shop'],['Tie shop','ties'],['Hats','hats'],['Wardrobe','wardrobe']]){
      const tab=button(tabs,label,()=>openWardrobe(ui,id));
      tab.setAttribute('aria-pressed',String(id===section));
    }
  }
  if(!shop)button(tabs,'Mirror',()=>openWardrobe(ui,'mirror'));
  const pieces=wardrobePieces(state,section);
  const rack=add(box,'div',null,'dome-grid outfit-rack');
  const active=()=>box.isConnected&&!box.closest('.hidden');
  function redraw(){
    if(!active())return;
    const top=box.closest('#panel-body').scrollTop;
    openWardrobe(ui,section);
    document.getElementById('panel-body').scrollTop=top;
  }
  if(section==='ties'){
    rack.classList.add('tie-counter');
    rack.setAttribute('aria-live','polite');
    const counter=add(box,'div',null,'tie-designer');
    tieDesigner(ui,counter,item=>{rack.replaceChildren();piece(item);});
    counter.append(rack);
    return;
  }
  if(!shop){
    const layers=state.apprenticeship.equipped.filter(id=>!COSMETICS.some(item=>item.id===id&&(item.look.formal||item.look.tie)));
    const suitCard=(suit,index)=>{
      const row=card(rack,(index===-1?'Original suit':'Suit '+(index+1))+' · '+suit.outfit);
      portrait(row,{...state,...suit},layers);
      const wearing=CLOTHING.every(k=>state[k]===suit[k])&&layers.length===state.apprenticeship.equipped.length;
      const wear=button(row,wearing?'Wearing':'Wear suit',async()=>{
        await act(index===-1?{type:'legacy_suit'}:{type:'wear_suit',index});refresh();redraw();
      });
      wear.disabled=wearing;
    };
    if(state.legacySuit)suitCard(state.legacySuit,-1);
    state.outfits.forEach(suitCard);
  }
  if((section==='shop'&&!hasUpgrade('pet-suit'))||(!shop&&state.pet&&hasUpgrade('pet-suit'))){
    piece(collectible('pet-suit'));
  }
  for(const item of pieces)piece(item);
  if(!rack.children.length)card(box,'Your wardrobe is empty','Your first fitting will appear here.');
  function piece(item){
    const pet=item.id==='pet-suit',worn=state.apprenticeship.equipped;
    const bought=pet?hasUpgrade(item.id):state.apprenticeship.cosmetics.includes(item.id),on=worn.includes(item.id);
    const row=card(rack,item.label);
    row.dataset.item=item.id;
    if(pet){
      const canvas=add(row,'canvas');canvas.width=264;canvas.height=374;
      const ctx=canvas.getContext('2d');ctx.translate(132,250);ctx.scale(6,6);
      drawPet(ctx,0,0,0,{kind:state.pet?.kind||'dog',attire:bought?state.petAttire:'suit'});
      if(bought){
        petButtons(ui,add(row,'div',null,'collect-actions'),async action=>{await act(action);refresh();redraw();});
        return;
      }
    }else portrait(row,state,outfitWith(worn,item));
    if(shop||item.slot==='board')add(row,'p',item.note);
    if(bought)add(row,'strong',on?'Wearing':'Owned');
    const lock=!bought&&(pet?(!state.pet&&'Adopt a pet first.'):cosmeticLock(state,item));
    if(lock)add(row,'small',lock);
    else if(!bought&&state.gold<item.price)add(row,'small','Need '+(item.price-state.gold)+' more gold');
    const price=item.price+' gold';
    const b=button(row,bought?(on?'Put away':'Wear now'):'Buy · '+price,async()=>{
      if(!bought && b.dataset.confirm!=='yes'){
        b.textContent='Confirm · '+price;b.dataset.confirm='yes';
        const cancel=button(row,'Cancel',()=>{b.dataset.confirm='';b.textContent='Buy · '+price;cancel.remove();});
        return;
      }
      const action=bought?{type:'apprenticeship_equip',id:item.id,worn:!on}:
        {type:pet?'buy_upgrade':'apprenticeship_buy_cosmetic',id:item.id,wear:false};
      box.inert=true;
      try{
        const {result}=await act(action);
        if(pet)ui.reportPurchase({name:item.label},result);
        if(result.audit)return;
        refresh();
        if(!bought)ui.sound('coin');
        if(!active())return;
        if(section!=='ties')return redraw();
        box.querySelector('small').textContent=state.gold+' GOLD';
        rack.replaceChildren();piece(item);box.inert=false;
        rack.querySelector('button').focus({preventScroll:true});
      }finally{box.inert=false;}
    },on?'':'primary');
    b.disabled=!!lock||(!bought&&state.gold<item.price);
  }
}
