import { NPC_LESSONS, localLesson, localRuleNumber } from '../data/npc-lessons.js';
import { RULE_LIBRARY } from '../data/rules.js';
import { ETHICS_ATLAS } from '../data/ethics-atlas.js';
import { US_BENCH } from '../data/court.js';
import { apiFetch } from '../online/client.js';

const shelves = RULE_LIBRARY.filter(s => s.code && ETHICS_ATLAS.places.some(p => p.code===s.code));
const creator = 'https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/'+ETHICS_ATLAS.sha+'/example-skills/';
function add(parent,tag,text,cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
function link(parent,label,url) {
  const a=add(parent,'a',label);
  a.href=url;
  a.target='_blank';
  a.rel='noopener noreferrer';
}

function showRule(box,shelf,lesson) {
  const place = ETHICS_ATLAS.places.find(p=>p.code===shelf.code);
  const number = localRuleNumber(shelf.code,lesson.rule);
  const rule = shelf.rules.find(r=>r.number===number);
  const citation = shelf.citation+' '+number;
  add(box,'strong',citation+' · '+(rule?.title || lesson.label));
  if (rule?.text?.trim()) {
    const details = add(box,'details');
    add(details,'summary','Read the library copy');
    add(details,'div',rule.text,'npc-rule');
  } else {
    add(box,'p','This snapshot lacks the rule text. Check the publisher before drawing a conclusion.');
  }
  add(box,'small',[shelf.snapshot,shelf.note].filter(Boolean).join(' · '));
  const sources=add(box,'div',null,'npc-actions');
  link(sources,shelf.publisher||'Publisher',rule?.url||shelf.officialUrl);
  link(sources,'Ethics Check · '+place.name,creator+place.path);
}

export function openNpcLessons(body,role,pack,online) {
  const teaching=role==='professor', lessons=NPC_LESSONS[role];
  body.scrollTop=0;
  const panel = add(body,'section',null,'npc-panel');
  add(panel,'strong',teaching?'Office hours · Ethics practice':'Ask the bailiff · Supreme Court');
  let selected = shelves.find(s=>s.code===pack);
  let statePicker;
  if (teaching) {
    const label=add(panel,'label','Choose the jurisdiction for your hypothetical');
    statePicker=add(label,'select');
    statePicker.append(new Option('Select a state…',''));
    for(const s of [...shelves].sort((a,b)=>a.title.localeCompare(b.title))) {
      statePicker.append(new Option(ETHICS_ATLAS.places.find(p=>p.code===s.code).name,s.code));
    }
    statePicker.value=selected?.code || '';
    add(panel,'small','Practice only. Check the applicable rule and date. This choice leaves your practice pack unchanged.');
  }
  const form=add(panel,'form');
  form.autocomplete='off';
  const label=add(form,'label',teaching?'Ask an ethics question':'Ask about the U.S. Court or our Mars courtroom');
  const input=add(label,'textarea');
  input.rows=2;
  input.maxLength=360;
  input.required=true;
  input.placeholder=teaching?'Can I share a client file with an AI tool?':'What is a quorum?';
  add(form,'small',online?'Ask Jev sends this question to TypeSafe for topic matching. Keep it fictional and omit private details. Topic buttons stay on this device.':'Local study mode. Type a topic or choose a question. The firm server can match questions with Jev when configured.');
  const submit=add(form,'button',online?'Ask Jev':'Find a lesson','primary');
  submit.type='submit';
  const status=add(panel,'small');
  status.setAttribute('role','status');
  const result=add(panel,'div');
  result.setAttribute('aria-live','polite');
  add(panel,'strong','Explore a question');
  const choices=add(panel,'div',null,'npc-actions');
  let revision=0, topic=null, mode='';
  const render=()=>{
    result.replaceChildren();
    if (!topic || !Object.hasOwn(lessons,topic)) {
      status.textContent=mode;
      return;
    }
    const lesson=lessons[topic];
    status.textContent=mode;
    const box=add(result,'article',null,'npc-card');
    add(box,'strong',lesson.question);
    add(box,'p',lesson.answer);
    if (teaching) {
      if (selected) showRule(box,selected,lesson);
      else add(box,'small','General issue spotting. Select a state above to see its rule and source.');
    } else if (lesson.source) {
      if(topic==='bench')add(box,'p',US_BENCH.map(j=>j.name).join(' · '));
      link(box,'U.S. Supreme Court · '+lesson.label,'https://www.supremecourt.gov/'+lesson.source);
    } else add(box,'small','LawScape · Mars court schedule');
  };
  if (statePicker) statePicker.onchange=()=>{
    selected=shelves.find(s=>s.code===statePicker.value);
    if (topic) render();
  };
  for (const [key,item] of Object.entries(lessons)) {
    const btn=add(choices,'button',item.label);
    btn.type='button';
    btn.title=item.question;
    btn.onclick=()=>{
      revision++;
      submit.disabled=false;
      topic=key;
      mode='Local lesson';
      input.value='';
      render();
      result.scrollIntoView({block:'nearest'});
    };
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const question=input.value.trim();
    if(!question || submit.disabled)return;
    const request=++revision;
    submit.disabled=true;
    result.replaceChildren();
    let match;
    mode='Local search';
    if (online) {
      status.textContent='Jev is finding a lesson…';
      try {
        const reply=await apiFetch('api/ask-npc',{method:'POST',body:{role,question},timeoutMs:12000});
        if(request!==revision || !panel.isConnected)return;
        if(reply.ok && reply.data?.ok) {
          match=reply.data.topic;
          mode='Matched by Jev';
        } else mode=reply.status===429?'Jev limit reached · Local search':'Jev unavailable · Local search';
      } catch { mode='Jev unavailable · Local search'; }
    }
    if(request!==revision || !panel.isConnected)return;
    submit.disabled=false;
    topic=match===undefined ? localLesson(role,question) : match;
    if(!topic || !Object.hasOwn(lessons,topic)) mode=(match===null?'Jev could not match that question.':mode+' · No clear match.')+' Try one topic below.';
    render();
    result.scrollIntoView({block:'nearest'});
  };
}
