import { CLERK_LIBRARY, clerkNotes } from '../data/clerk-cases.js';
import { publicCaseTerms, suggestCaseTerms } from '../data/clerk-terms.js';
import { apiFetch } from '../online/client.js';
import { Actor } from '../entities/actor.js';

function append(parent,tag,text='',style=''){
  const node=document.createElement(tag);
  node.textContent=text;
  if(style)node.className=style;
  parent.append(node);
  return node;
}

function source(parent,text,href){
  const a=append(parent,'a',text+' ↗');
  a.href=href;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}

export function openCaseLaw(body,clerk,connected){
  const nora=clerk==='nora', name=nora?'Nora':'Mateo';
  body.scrollTop=0;
  const panel=append(body,'section','','npc-panel clerk-panel');
  const intro=append(panel,'div','','district-speaker');
  const avatar=append(intro,'canvas');
  avatar.width=120;avatar.height=170;
  avatar.setAttribute('aria-hidden','true');
  const ctx=avatar.getContext('2d');
  ctx.scale(1.8,1.8);
  new Actor(0,0,{robotLawClerk:clerk}).draw(ctx,33,89,0);
  const bio=append(intro,'div');
  append(bio,'strong',name+' · Robot law clerk');
  append(bio,'p',nora?'I’ll find the passage you can use to test an argument.':'Let’s check the opinion before we rely on a case.');
  append(bio,'small','Private study · No Ethics cost · No firm chat');
  const form=append(panel,'form');
  form.autocomplete='off';
  const input=append(append(form,'label','Ask about a case, citation or topic'),'input');
  input.required=true;
  input.maxLength=240;
  input.placeholder=nora?'When can I cross-examine a witness?':'What must a jury decide?';
  const controls=append(form,'div','','npc-actions');
  const ask=append(controls,'button','Ask '+name,'primary');
  ask.type='submit';
  const examples=nora?['Crawford','Delivery drivers','Job transfers']:['Apprendi','Injunctions','Arbitration'];
  for(const example of examples){
    const button=append(controls,'button',example);
    button.type='button';
    button.onclick=()=>{input.value=example;form.requestSubmit();};
  }
  const library=append(form,'select');
  library.setAttribute('aria-label','Browse the clerk’s library');
  library.append(new Option('Browse '+CLERK_LIBRARY.length+' Supreme Court cases…',''));
  for(const note of CLERK_LIBRARY)library.append(new Option(note.caption,note.caption));
  library.onchange=()=>{
    if(!library.value)return;
    input.value=library.value;
    library.selectedIndex=0;
    form.requestSubmit();
  };
  append(form,'small','Your question stays here. These case notes describe past decisions. Check current authority before relying on them.');
  const notes=append(panel,'div','','clerk-notes');
  notes.setAttribute('aria-live','polite');
  const research=append(panel,'form','','npc-card');
  research.autocomplete='off';
  append(research,'strong',connected?'CourtListener · MCP':'CourtListener · Web search');
  const fields=append(research,'div','','clerk-fields');
  const terms=append(append(fields,'label','Public search terms'),'input');
  terms.required=true;
  terms.maxLength=100;
  terms.placeholder='Brown v. Board of Education';
  const scope=append(append(fields,'label','Courts'),'select');
  scope.append(new Option('All U.S. courts','all'),new Option('U.S. Supreme Court','scotus'));
  append(research,'small',(connected?'Search sends these terms and court selection to CourtListener through the firm server.':'In-game MCP search is offline. Open CourtListener in a new tab to search these terms.')+' Leave out private details.');
  const actions=append(research,'div','','npc-actions');
  const submit=append(actions,'button',connected?'Search CourtListener':'Open CourtListener ↗','primary');
  submit.type='submit';
  const status=append(research,'small');
  status.setAttribute('role','status');
  const results=append(panel,'div','','clerk-notes');
  results.setAttribute('aria-live','polite');
  let revision=0;
  function clearSearch(){
    revision++;
    results.replaceChildren();
    status.textContent='';
    submit.disabled=false;
  }
  terms.oninput=scope.onchange=clearSearch;
  input.oninput=()=>{
    clearSearch();
    terms.value='';
    notes.replaceChildren();
  };
  form.onsubmit=event=>{
    event.preventDefault();
    clearSearch();
    notes.replaceChildren();
    const question=input.value.trim();
    if(!question)return;
    const matches=clerkNotes(question);
    terms.value=matches.length===1?matches[0].caption:suggestCaseTerms(question);
    if(!matches.length)append(notes,'p',name+' · I don’t have a passage for that in my library. Review the terms below to search more opinions.');
    for(const entry of matches){
      const card=append(notes,'article','','npc-card');
      append(card,'strong',entry.caption);
      append(card,'small',entry.credit+' · '+entry.date);
      append(card,'p',entry.answer);
      append(card,'blockquote','“'+entry.quote+'”');
      source(card,entry.pin+' · Read the opinion',entry.url);
    }
    if(!matches.length){
      terms.focus({preventScroll:true});
      research.scrollIntoView({block:'nearest'});
    }else notes.scrollIntoView({block:'nearest'});
  };
  research.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    clearSearch();
    const query=publicCaseTerms(terms.value);
    if(!query){
      status.textContent='Use up to 12 public keywords, a case name or a reporter citation. Omit contact details and search operators.';
      return;
    }
    const link=new URL('https://www.courtlistener.com/');
    link.searchParams.set('q',query);
    link.searchParams.set('type','o');
    if(scope.value==='scotus')link.searchParams.set('court','scotus');
    if(!connected){
      window.open(link.href,'_blank','noopener,noreferrer');
      return;
    }
    const turn=revision;
    submit.disabled=true;
    status.textContent=name+' · Searching opinions…';
    let response;
    try{
      response=await apiFetch('api/ask-clerk',{method:'POST',timeoutMs:11000,body:{clerk,terms:query,scope:scope.value}});
    }catch{ /* Retain the reviewed terms for retry. */ }
    if(turn!==revision||!panel.isConnected)return;
    submit.disabled=false;
    const hits=response?.data?.results;
    if(response?.ok&&Array.isArray(hits)){
      status.textContent=hits.length?name+' · I found '+hits.length+(hits.length===1?' opinion.':' opinions.')+' Check each opinion and its later history before relying on it.':'I found no matching opinions. Try fewer terms or a wider court selection.';
      for(const hit of hits){
        const item=append(results,'article','','npc-card');
        source(item,hit.title,hit.url);
        append(item,'small',[hit.citation,hit.court,hit.date].filter(Boolean).join(' · '));
        if(hit.snippet){
          append(item,'small','CourtListener search excerpt');
          append(item,'blockquote',hit.snippet);
        }
      }
    }else if(response?.expired)status.textContent='Sign in to the firm to search here.';
    else if(response?.status===429)status.textContent='Please pause between searches. Both clerks share 20 searches per day, resetting at midnight UTC.';
    else status.textContent='The in-game search is unavailable. Try again or open CourtListener.';
    source(results,'View search on CourtListener',link.href);
    status.scrollIntoView({block:'start'});
  };
}
