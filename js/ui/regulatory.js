import { MARKETS, MARKET_GROUPS, US_MARKETS, TOPICS, SEARCH_LIMIT, regulatoryDay, remainingSearches } from '../data/regulatory.js';
import { ETHICS_ATLAS } from '../data/ethics-atlas.js';
import { drawAtlas, marketAt, arcs } from '../world/regulatory-map.js';
import { apiFetch } from '../online/client.js';

const tracker='https://www.techieray.com/GlobalAIRegulationTracker';
const profiles='https://www.techieray.com/ai-regulation';
const guide='https://www.techieray.com/ai-contract-guide';
const materials=[
  ['AI contracting guide','Check who can use customer data for model training.',guide],
  ['Jurisdiction profiles','Compare the status summaries for two places.',profiles],
  ['API and MCP','Explore the tracker’s research tools.','https://www.techieray.com/integrations'],
];

// LawScape study prompts. No cached tracker records or inferred legal status.
const readings={
  AU:['Privacy guidance · OAIC','A colleague wants to paste a draft into a new AI service. What would you check about the provider’s use of the draft?',
    'https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/guidance-on-privacy-and-the-use-of-commercially-available-ai-products'],
  CA:['Automated decisions · Government of Canada','An agency uses software to rank applications for human review. Which details decide whether the directive covers that use?',
    'https://www.canada.ca/en/government/system/digital-government/digital-government-innovations/responsible-use-ai/automated-decision-making/guide-scope-directive-automated-decision-making.html'],
  EU:['Artificial Intelligence Act · EUR-Lex','Check the current text, identify the relevant actor and find when the provision applies.',
    'https://eur-lex.europa.eu/eli/reg/2024/1689'],
  GB:['AI and data protection · ICO','A customer asks why software flagged an application. What would a useful explanation include?',
    'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/'],
  SG:['AI governance framework · PDPC','A team wants to automate fraud screening. Which decisions should a person review?',
    'https://www.pdpc.gov.sg/help-and-resources/2020/01/model-ai-governance-framework'],
  US:['AI Risk Management Framework · NIST','Choose a use of AI in the firm. What evidence would you collect to measure one risk before rollout?',
    'https://www.nist.gov/itl/ai-risk-management-framework'],
};

const localKey='lawscape.regulatory.v1';
let fallback=null;
export function localAllowance(now,consume=false){
  let previous=fallback;
  try{previous=JSON.parse(localStorage.getItem(localKey))??fallback;}catch{/* Storage may be disabled. */}
  const day=regulatoryDay(now);
  const left=remainingSearches(previous,now);
  if(!consume)return {ok:true,day,left};
  if(left<=0)return {ok:false,day,left:0,code:'daily_limit'};
  fallback={day,count:SEARCH_LIMIT-left+1};
  try{localStorage.setItem(localKey,JSON.stringify(fallback));}catch{/* Keep this session's count. */}
  return {ok:true,day,left:left-1};
}

function jurisdictionNames(){
  const names=new Intl.DisplayNames(['en'],{type:'region'});
  const regions=MARKETS.map(code=>[code,names.of(code)||code]);
  const states=US_MARKETS.map(code=>[code,'US · '+(ETHICS_ATLAS.places.find(p=>p.code===code.slice(3).toLowerCase())?.name||code)]);
  return [...regions,...Object.entries(MARKET_GROUPS),...states].sort((a,b)=>a[1].localeCompare(b[1],'en'));
}

export function regulatoryRoom({page,add,button,card,link,online,onDispose}){
  function exhibit(index){
    const [name,copy,url]=materials[index];
    const box=page('Ray’s Regulatory Room','LQ HQ  /  techieray',name,copy);
    link(box,'Open '+name+' ↗',url);
    button(box,'Global Regulatory Map',screen,'primary');
  }
  function screen(){
    const box=page('Ray’s Regulatory Room','LQ HQ   /   FLOOR 04','Global Regulatory Map');
    box.classList.add('ray-room');
    const firm=online();
    const grid=add(box,'div',null,'ray-grid');
    const center=add(grid,'div');
    const display=add(center,'div',null,'ray-display');
    const stage=add(display,'div',null,'ray-stage');
    const canvas=add(stage,'canvas');
    canvas.setAttribute('aria-label','World map. Select a jurisdiction on the map or use the list below.');
    canvas.setAttribute('role','img');
    const network=traffic(stage);
    const tip=add(stage,'span',null,'ray-tip');
    tip.hidden=true;
    const ticker=add(display,'div',null,'ray-ticker');
    const tag=add(ticker,'strong','Simulated');
    tag.title='Fictional activity for the game. These counts do not come from TechieRay.';
    const strip=add(add(ticker,'div'),'div',null,'ray-strip');
    for(const [market,subject,count] of signals){
      const item=add(strip,'span');
      add(item,'b',market);
      item.append(' '+subject+' ');
      add(item,'em',count);
    }
    const twin=strip.cloneNode(true);
    twin.setAttribute('aria-hidden','true');
    strip.parentNode.append(twin);
    const motion=add(ticker,'button');
    motion.type='button';
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function setMotion(paused){
      display.classList.toggle('paused',paused);
      if(paused)network.pauseAnimations();else network.unpauseAnimations();
      motion.textContent=paused?'▶':'Ⅱ';
      motion.title=paused?'Play simulated ticker and map motion':'Pause simulated ticker and map motion';
      motion.setAttribute('aria-label',motion.title);
    }
    motion.onclick=()=>setMotion(!display.classList.contains('paused'));
    const respectMotion=()=>setMotion(reduced.matches);
    reduced.addEventListener('change',respectMotion);
    respectMotion();

    const legend=add(center,'div',null,'ray-legend');
    const selected=add(legend,'strong');
    add(legend,'span','Gold dots mark study guides');
    const form=add(center,'form');
    form.autocomplete='off';
    const country=add(add(form,'label','Jurisdiction'),'select');
    const names=new Map(jurisdictionNames());
    for(const [code,name] of names)add(country,'option',name).value=code;
    const topic=add(add(form,'label','Focus'),'select');
    for(const [id,[name]] of Object.entries(TOPICS))add(topic,'option',name).value=id;
    const submit=add(form,'button','Search','primary');submit.type='submit';submit.disabled=true;

    let key,clear;
    const portal='https://www.techieray.com/subscription/portal';
    if(firm){
      const account=add(center,'div',null,'ray-auth');
      const label=add(account,'label','Your TechieRay API key');
      link(account,'Get or manage a key ↗',portal);
      const row=add(account,'div');
      key=add(row,'input');
      key.type='password';key.id='ray-personal-key';key.maxLength=512;key.spellcheck=false;
      key.placeholder='Paste your personal key';key.autocomplete='off';key.autocapitalize='off';
      label.htmlFor=key.id;
      clear=add(row,'button','Clear');
      clear.type='button';clear.disabled=true;
      clear.onclick=()=>{forget();results.replaceChildren();update();key.focus();};
      key.oninput=()=>{results.replaceChildren();update();};
      key.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!submit.disabled)run(true);}};
      const hint=add(account,'p','Requires a plan with API access. LawScape forwards the key to TechieRay for each search and clears it when you close this map.');
      hint.id='ray-key-note';key.setAttribute('aria-describedby',hint.id);
      key.disabled=true;
    }
    const counter=add(center,'p','Checking today’s searches…','ray-status');
    counter.setAttribute('role','status');
    const retry=button(center,'Check searches again',()=>run(false));
    retry.hidden=true;
    const results=add(center,'div',null,'ray-hits');
    results.setAttribute('aria-live','polite');

    const side=add(grid,'aside');
    const head=add(side,'div',null,'ray-brand');
    add(head,'small','techieray');
    link(head,'Global AI Regulation Tracker ↗',tracker);
    add(head,'p','Free accounts get three daily AI questions on TechieRay’s site.');
    link(head,'Sign in or create an account ↗',portal);
    for(const [title,copy,url] of materials){
      const row=add(side,'div');
      link(row,title+' ↗',url);
      add(row,'p',copy);
    }
    const more=add(side,'div',null,'ray-more');
    link(more,'Plans ↗','https://www.techieray.com/pricing');
    link(more,'Terms ↗','https://www.techieray.com/CommercialTermsOfService');

    let busy=false,timer,disposed=false,remaining=null,enabled=true;
    function select(code){
      if(!names.has(code))return;
      country.value=code;
      selected.textContent=names.get(code);
      drawAtlas(canvas,code);
      results.replaceChildren();
    }
    function at(e){
      const r=canvas.getBoundingClientRect();
      return marketAt(canvas,(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height);
    }
    country.onchange=()=>select(country.value);
    topic.onchange=()=>results.replaceChildren();
    canvas.onclick=e=>{if(!busy)select(at(e));};
    canvas.onpointermove=e=>{
      if(e.pointerType==='touch')return;
      const name=names.get(at(e));
      tip.hidden=!name;
      if(!name)return;
      tip.textContent=name;
      const bounds=canvas.getBoundingClientRect();
      tip.style.left=Math.max(0,Math.min(bounds.width-tip.offsetWidth,e.clientX-bounds.left+12))+'px';
      tip.style.top=Math.max(0,e.clientY-bounds.top-36)+'px';
    };
    canvas.onpointerleave=()=>{tip.hidden=true;};
    select('AU');

    function showResults(data,query){
      results.replaceChildren();
      add(results,'h4',names.get(query.country)+' · '+TOPICS[query.topic][0]);
      if(firm){
        link(results,'Global AI Regulation Tracker · techieray ↗',tracker);
        if(!data.results.length)add(results,'p','No matching records. Try a broader topic or browse the tracker.');
        for(const item of data.results)link(results,item.title+' ↗',item.url);
      }else{
        const study=card(results,'LawScape study guide',TOPICS[query.topic][1]);
        const reading=readings[query.country];
        if(reading){
          link(study,reading[0]+' ↗',reading[2]);
          add(study,'p',reading[1]);
        }
        link(study,'Open the techieray profile for '+names.get(query.country)+' ↗',tracker+'?jurisdiction='+encodeURIComponent(query.country));
        if(query.country.startsWith('US-')){
          const entry=ETHICS_ATLAS.places.find(p=>p.code===query.country.slice(3).toLowerCase());
          if(entry?.publisher)link(study,'Check local professional conduct rules ↗',entry.publisher);
        }
      }
      results.scrollIntoView({block:'nearest'});
    }
    function forget(){
      if(key){key.value='';clear.disabled=true;submit.disabled=true;}
    }
    function update(message){
      if(key){
        key.disabled=busy||!enabled||remaining===0;
        clear.disabled=busy||!key.value;
      }
      submit.disabled=busy||!enabled||!remaining||!!(key&&!key.value.trim());
      const balance=remaining==null?'':remaining+' of '+SEARCH_LIMIT+' searches left · Resets at midnight UTC';
      const mode=remaining===0?'Daily limit reached':firm?'Personal search':'Local study guide';
      counter.textContent=[message||mode,balance].filter(Boolean).join(' · ');
    }
    async function run(search){
      if(busy||disposed)return;
      busy=true;
      submit.disabled=country.disabled=topic.disabled=true;
      if(key)clear.disabled=key.disabled=true;
      retry.hidden=true;
      clearTimeout(timer);
      const query={country:country.value,topic:topic.value};
      if(search){counter.textContent='Searching '+selected.textContent+'…';results.replaceChildren();}
      let message;
      try{
        const reply=firm?await apiFetch('api/regulatory',search?
          {method:'POST',body:{...query,apiKey:key.value.trim()},timeoutMs:16000}:{timeoutMs:5000}):null;
        if(disposed||!box.isConnected)return;
        const data=firm?reply.data:localAllowance(Date.now(),search);
        if(reply?.expired){forget();message='Sign in to the firm again.';enabled=false;return;}
        if(!data)throw new Error();
        if(typeof data.live==='boolean')enabled=data.live;
        if(Number.isInteger(data.left))remaining=data.left;
        if(data.code==='disabled')enabled=false;
        if(!enabled)message='Online searches are off. Open the tracker directly.';
        else if(!data.ok){
          if(['invalid_key','unverified','key_required'].includes(data.code))forget();
          message=errors[data.code]||'Couldn’t complete the search. Try again.';
          retry.hidden=!['expired','busy'].includes(data.code)&&!!search;
        }else if(search){
          if(firm&&!Array.isArray(data.results))throw new Error();
          showResults(data,query);
        }
        if(remaining===0){
          forget();
          const untilReset=Math.min(86400000,Math.max(30000,(data.day+1)*86400000-Date.now()+500));
          if(data.inFlight)message='Waiting for other searches to finish.';
          timer=setTimeout(()=>run(false),data.inFlight||data.code==='busy'?5000:untilReset);
        }
      }catch{
        message='Couldn’t check the search balance. Reconnect or open the tracker directly.';
        remaining=null;
        retry.hidden=false;
      }finally{
        busy=false;country.disabled=topic.disabled=false;
        if(!disposed)update(message);
      }
    }
    form.onsubmit=e=>{e.preventDefault();if(!submit.disabled)run(true);};
    const clearOnExit=()=>{forget();results.replaceChildren();};
    window.addEventListener('pagehide',clearOnExit);
    onDispose(()=>{
      disposed=true;clearOnExit();clearTimeout(timer);
      reduced.removeEventListener('change',respectMotion);
      window.removeEventListener('pagehide',clearOnExit);
      network.pauseAnimations();
      strip.parentNode.replaceChildren();
    });
    run(false);
  }
  return {regulatory_map:screen,ray_guide:()=>exhibit(0),ray_profiles:()=>exhibit(1)};
}

const errors={
  key_required:'Enter your personal TechieRay key.',
  invalid_key:'TechieRay could not accept this key. Check your account and try again.',
  unverified:'TechieRay did not confirm API access. Check your plan or try a broader search.',
  provider_limit:'TechieRay’s usage limit was reached. Check your plan.',
  unavailable:'TechieRay is unavailable. Try again later.',
  expired:'The search timed out. Check the remaining balance.',
  visit_room:'Return to Ray’s Regulatory Room to search.',
  busy:'Other searches are still running.',
  daily_limit:'Daily limit reached',
};

// Illustrative activity only. Never mix actual records or player queries
// into the shared display. Keep the simulated label fixed beside the feed.
const signals=[
  ['US','AI reviews','18'],['EU','Drafts','06'],['SG','Filings','11'],
  ['AU','Notices','09'],['CA','Audits','04'],['UK','Briefs','12'],
];

function traffic(parent){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 1440 600');
  for(const [i,path] of arcs.entries()){
    const dot=document.createElementNS(ns,'circle');
    dot.setAttribute('r','5');
    const motion=document.createElementNS(ns,'animateMotion');
    motion.setAttribute('path',path);
    motion.setAttribute('dur',(4+i*1.5)+'s');
    motion.setAttribute('begin','-'+(i*1.8)+'s');
    motion.setAttribute('repeatCount','indefinite');
    dot.append(motion);svg.append(dot);
  }
  parent.append(svg);
  return svg;
}
