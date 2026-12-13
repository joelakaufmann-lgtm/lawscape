import { state } from '../state.js';
import { CAMPUS } from '../data/campus.js';
import { LQ_FLOORS, LQ_PREVIEW, LQ_PROGRAMS, LQ_AI, LQ_STORIES, JANE_STREET, FOUNDERS } from '../data/legalquants.js';

export function legalQuants({page,add,button,link,card,go}) {
  function lift(){
    const box=page('LQ HQ','LegalQuants  /  '+(LQ_PREVIEW?'Preview':'Members'),'Choose a floor',
      LQ_PREVIEW?'All floors are open during the preview.':'The upper floors are reserved for LegalQuants members.');
    box.classList.add('lq-lift');
    for(const [i,id] of LQ_FLOORS.entries()){
      const [,name,description]=CAMPUS[id];
      const b=button(box,(i||'G')+'   ·   '+name,()=>go(id,id==='lq_lobby'?{x:7,y:7}:null,true));
      add(b,'span',id===state.zone?'You’re here':description);
      b.disabled=id===state.zone;
    }
    box.querySelector('button:enabled')?.focus();
  }
  function program([name,copy,url]){
    const box=page('LQ HQ · Founders’ Lobby','LegalQuants  /  Academy',name,copy);
    link(box,name+' ↗',url);
    add(box,'small','Opens '+new URL(url).hostname+' in a new tab');
    box.querySelector('a').focus();
  }
  function founder(id){
    const {name,role,bio}=FOUNDERS[id];
    const pageEl=page(name,'LQ HQ  /  Founders’ Lobby',role+' of LegalQuants');
    const box=add(pageEl,'div',null,'lq-bio');
    const portrait=add(box,'div',null,'lq-statue');
    const img=add(portrait,'img');
    img.src='assets/mars/'+id+'.webp';
    img.alt='White marble statue of '+name;
    const text=add(box,'div');
    for(const para of bio)add(text,'p',para);
    if(id==='jamie-tso')link(text,'Read “The Jane Street of Law” ↗','https://www.legalquants.com/'+JANE_STREET);
  }
  function newsroom(){
    const box=page('MBC · Earth desk','MBC  /  LegalQuants','Dispatches from Earth');
    for(const section of ['Newsroom','Insights']){
      add(box,'h4',section);
      const grid=add(box,'div',null,'dome-grid lq-news');
      for(const [source,date,title,copy,path] of LQ_STORIES){
        if(source!==section)continue;
        const item=card(grid,title,copy);
        item.prepend(add(item,'small',date));
        link(item, 'Read the '+(source==='Newsroom'?'release':'essay')+' ↗','https://www.legalquants.com/'+path);
      }
      link(box,'More from LegalQuants '+section+' ↗','https://www.legalquants.com/'+section.toLowerCase());
    }
  }
  function exhibit(number,title,intro){
    return page('LQ Laboratory','LQAI  /  Exhibit 0'+number+'   ·   Simulated matter',title,intro);
  }
  function review(){
    const box=exhibit(1,'Compare three agreements','Each row represents an agreement. Choose a term to trace the answer to the original clause.');
    const table=add(box,'table',null,'lq-matrix');
    const header=add(table,'tr');
    for(const label of ['File','Term','Notice'])add(header,'th',label);
    const source=card(box,'Source text','Choose any cell above.');
    for(const [name,term,days] of [['Atlas',12,30],['Phobos',24,60],['Ares',6,15]]){
      const row=add(table,'tr');add(row,'th',name);
      for(const [cell,clause] of [[term+' mo.','This agreement runs for '+term+' months from signature.'],[days+' days','Either party may terminate on '+days+' days’ written notice.']]){
        const b=button(add(row,'td'),cell,()=>{
          for(const other of table.querySelectorAll('button'))other.setAttribute('aria-pressed',String(b===other));
          source.firstChild.textContent=name+' · § '+(b.parentElement.cellIndex===1?'2':'4');
          source.lastChild.textContent='“'+clause+'”';
        });
      }
    }
    source.setAttribute('aria-live','polite');
    link(box,'Explore LQAI at LegalQuants ↗',LQ_AI);
  }
  function playbook(){
    const box=exhibit(2,'Run a playbook','The lab’s sample agreement requires at least 30 days’ notice. Check a draft against that position.');
    card(box,'Ares · § 4','Either party may terminate on 15 days’ written notice.');
    const check=button(box,'Check the clause',()=>{
      const diff=card(box,'15 days short');
      add(diff,'del','15 days’ written notice');
      add(diff,'ins','30 days’ written notice');
      add(diff,'p','The suggested edit is ready for a lawyer to review.');
      check.replaceWith(diff);
      diff.tabIndex=-1;
      diff.focus();
    },'primary');
    link(box,'Explore LQAI at LegalQuants ↗',LQ_AI);
  }
  function routing(){
    const box=exhibit(3,'Where does the file go?','A self-hosted team can group files, chats and skills by matter. The Atlas team has marked this file for local processing only.');
    const log=card(box,'Audit log','Choose a model to test the matter’s routing rule. No files leave the game.');
    log.setAttribute('aria-live','polite');
    for(const local of [false,true])button(box,local?'Local model':'Cloud model',()=>{
      add(log,'p',local?'Atlas · Local · Allowed. The model runs on the team’s machine.':'Atlas · Cloud · Blocked. Choose a model inside the local environment.');
    });
    link(box,'Explore LQAI at LegalQuants ↗',LQ_AI);
  }
  const actions={lq_lift:lift,lq_review:review,lq_playbook:playbook,lq_routing:routing,earth_news:newsroom};
  for(const [action,programInfo] of Object.entries(LQ_PROGRAMS))actions[action]=()=>program(programInfo);
  return {actions,founder};
}
