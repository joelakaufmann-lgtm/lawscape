import { NPC_LESSONS, localLesson, localRuleNumber } from '../data/npc-lessons.js';
import { RULE_LIBRARY } from '../data/rules.js';
import { ETHICS_ATLAS } from '../data/ethics-atlas.js';
import { US_BENCH } from '../data/court.js';
import { narrate, endNarration } from '../audio/voice.js';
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

function showRule(box,place,lesson) {
  const shelf = shelves.find(s=>s.code===place.code);
  if (!shelf) {
    add(box,'strong',place.name+' · '+lesson.label);
    add(box,'p','General issue spotting only. No local rule shelf. Confirm the applicable provision and date with the publisher.');
    if(place.unconfirmed)add(box,'small','The snapshot includes unconfirmed research copies.');
    const sources=add(box,'div',null,'npc-actions');
    link(sources,'Publisher',place.publisher);
    link(sources,'Conduct record',creator+place.path);
    link(sources,'Coverage limits',creator+'ethics-check-'+place.code+'/BUILD-NOTES.md');
    return;
  }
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

export function openNpcLessons(body,role,pack,online,startQuiz=false,openCheck) {
  const teaching=role==='professor', lessons=NPC_LESSONS[role];
  body.scrollTop=0;
  const panel = add(body,'section',null,'npc-panel');
  add(panel,'strong',teaching?'Office hours · Ethics practice':'Ask the bailiff · Supreme Court');
  const places=ETHICS_ATLAS.places;
  let selected = places.find(p=>p.code===pack);
  let statePicker;
  if (teaching) {
    const label=add(panel,'label','Choose the jurisdiction for your hypothetical');
    statePicker=add(label,'select');
    statePicker.append(new Option('Select a jurisdiction…',''));
    for(const place of [...places].sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
      statePicker.append(new Option(place.name,place.code));
    }
    statePicker.onchange=()=>{
      selected=places.find(p=>p.code===statePicker.value);
      if (topic) render();
    };
    if(openCheck)add(panel,'button','Try a source check','primary').onclick=()=>openCheck(selected?.code);
    statePicker.value=selected?.code || '';
    add(panel,'small','Source checks are pending independent legal review. Check the applicable rule and date. This choice leaves your practice pack unchanged.');
  }
  if(teaching){
    const quiz=add(panel,'article',null,'npc-card');
    const problems=[
      ['confidence','A courier log names your client. May you upload it to a public tool for a summary?',['Upload the log now','Check permission, retention and access first'],1,'Who else could read the log?'],
      ['conflict','A rider and a fleet operator both ask you to represent them against each other. What comes first?',['Identify adverse interests and check whether consent can work','Accept both if each pays half'],0,'Would winning for one hurt the other?'],
      ['funds','The client and a repair shop dispute part of a settlement. What should you do first?',['Keep all of it as your fee','Identify and separate the disputed portion'],1,'Which amount is actually disputed?'],
      ['confidence','One fact changes. You write a wholly fictional courier log with no client information. What changed?',['The exercise no longer exposes the original log','The real file can now be uploaded too'],0,'What information actually leaves the office?'],
    ];
    let index=0,score=0;
    const start=()=>{index=score=0;selected??=places.find(p=>p.code==='nv');statePicker.value=selected.code;question();};
    function question(){
      quiz.replaceChildren();
      const [key,text,answers,correct,hint]=problems[index];
      const lesson=lessons[key], place=selected;
      add(quiz,'small','Professor Jev · '+(index===3?'One fact changes':'Question '+(index+1)+' of 3')+' · '+place.name+' · General practice · Ungraded · Independent review pending');
      add(quiz,'strong',text);
      const actions=add(quiz,'div',null,'npc-actions');
      const audio=add(quiz,'small');
      audio.setAttribute('role','status');
      function speak(line) {
        audio.textContent=narrate(line) ? '' : 'Voice unavailable. Check Character voices and mute in Settings.';
      }
      const spoken=text+' A. '+answers[0]+'. B. '+answers[1]+'.';
      speak(spoken);
      for(const [n,answer] of answers.entries()){
        add(actions,'button',(n?'B · ':'A · ')+answer).onclick=()=>{
          actions.replaceChildren();
          if(n===correct)score++;
          add(actions,'strong','Your answer · '+answer);
          const reason=(n===correct?'Good call. ':'Try this approach. ')+(index===3?'A fictional log avoids exposing the client. Permission for the real file is a separate issue.':lesson.answer);
          add(quiz,'p',reason);speak(reason);
          if(index===3)add(quiz,'strong','Practice complete · '+score+' of 4 correct including the follow-up');
          const nav=add(quiz,'div',null,'npc-actions');
          add(nav,'button','Replay explanation').onclick=()=>speak(reason);
          add(nav,'button',['Next question','Next question','Change one fact','Play again'][index],'primary').onclick=()=>{
            if(index===3)start();else{index++;question();}
            quiz.scrollIntoView({block:'nearest'});
          };
          showRule(quiz,place,lesson);
        };
      }
      add(actions,'button','Hint').onclick=e=>{e.currentTarget.textContent=hint;speak(hint);};
      add(actions,'button','Replay question').onclick=()=>speak(spoken);
      add(actions,'button','Stop voice').onclick=endNarration;
    }
    const offer=()=>{endNarration();quiz.replaceChildren();add(quiz,'button','Quiz me · 3 questions + a follow-up','primary').onclick=start;};
    if(startQuiz)start();else offer();
    statePicker.addEventListener('change',offer);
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
      narrate(lesson.answer);
      add(box,'button','Replay lesson').onclick=()=>narrate(lesson.answer);
      if (selected) showRule(box,selected,lesson);
      else add(box,'small','General issue spotting. Select a jurisdiction above for local sources.');
    } else if (lesson.source) {
      if(topic==='bench')add(box,'p',US_BENCH.map(j=>j.name).join(' · '));
      link(box,'U.S. Supreme Court · '+lesson.label,'https://www.supremecourt.gov/'+lesson.source);
    } else add(box,'small','LawScape · Mars court schedule');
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
        if(request!==revision || !panel.isConnected || panel.closest('#panel.hidden'))return;
        if(reply.ok && reply.data?.ok) {
          match=reply.data.topic;
          mode='Matched by Jev';
        } else mode=reply.status===429?'Jev limit reached · Local search':'Jev unavailable · Local search';
      } catch { mode='Jev unavailable · Local search'; }
    }
    if(request!==revision || !panel.isConnected || panel.closest('#panel.hidden'))return;
    submit.disabled=false;
    topic=match===undefined ? localLesson(role,question) : match;
    if(!topic || !Object.hasOwn(lessons,topic)) mode=(match===null?'Jev could not match that question.':mode+' · No clear match.')+' Try one topic below.';
    render();
    result.scrollIntoView({block:'nearest'});
  };
}
