import { newVisit, unlockVisit, visitStep } from '../data/kids-court.js';
import { visitPacket } from '../data/witness-visit.js';
import { readSpeech, endNarration } from '../audio/voice.js';
import { trialStage } from './trial-stage.js';
import { now } from '../clock.js';

const names = { juniper: 'Judge Juniper', quill: 'Dara Quill, prosecutor', marsh: 'Theo Marsh, defense lawyer' };
const voices = {
  juniper: { key: 'kids-juniper', gender: 'female', rate: .9, pitch: 1.02 },
  quill: { key: 'kids-quill', gender: 'female', rate: .92 },
  marsh: { key: 'kids-marsh', gender: 'male', rate: .92 },
};
const judge = { surname: 'Juniper', look: { robotCrew: 'juniper', suit: '#252a3d', shirt: '#f6efe0', tie: '#9b8ae0' } };
const counsel = [{ robotLawClerk: true, suit: '#2b5f6b' }, { robotLawClerk: true, suit: '#6b3f4e' }];
const accused = { skin: 2, hair: 1, hairStyle: 3, suit: '#5a6472', tie: '#c9d4dc' };

function add(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}
function button(parent, text, fn, cls) {
  const b = add(parent, 'button', text, cls);
  b.type = 'button'; b.onclick = fn;
  return b;
}

export function createKidsCourt(openPanel,close,api) {
  const stage=trialStage();
  let state=null,script=null,panel=null,session='',since=0;
  const visible=()=>panel?.isConnected&&!panel.closest('#panel')?.classList.contains('hidden');
  const question=()=>state?.stage==='stand'?script.stories[state.story].questions[state.at]:null;
  function end(){
    if(!state)return;
    endNarration();
    panel?.remove();
    panel=state=script=null;
    stage.clear();
  }
  function finish(){end();close();}
  function say(text,who='juniper'){
    if(!state||state.paused||!script||!visible())return;
    endNarration();
    readSpeech(text,voices[who],{explicitPlayback:true,narration:true});
  }
  function move(op){
    if(!state||!script||!visible())return;
    state=visitStep(state,op,question());
    if(state.stage==='stopped'){script=null;stage.clear();}
    since=now();
    render();
  }
  function bar(){return add(panel,'div',null,'kc-bar');}
  function choice(parent,label,op,primary=false){
    return button(parent,label,()=>move(op),primary?'kc-main':'');
  }
  function head(title){
    const h=add(panel,'h3',title);h.tabIndex=-1;
  }
  function welcome(){
    head('Invited adult testers only');
    add(panel,'p','Kids’ Court is an independent LawScape witness practice. No children may participate. Use only the pretend story. Never rehearse a real case here.');
    add(panel,'p','Juniper uses a fixed script. No AI, recording, transcript, score or verdict. The private code unlocks this visit on this device. Close the panel to clear it.');
    const label=add(panel,'label','Adult tester code','kc-box');
    const code=add(label,'input');
    code.type='password';code.autocomplete='off';code.spellcheck=false;code.maxLength=64;
    const consent=add(panel,'label',null,'kc-check');
    const check=add(consent,'input');check.type='checkbox';
    consent.append('I am 18 or older, have an invitation and will test without children present.');
    const status=add(panel,'p');status.setAttribute('role','status');
    const actions=bar();
    const unlock=button(actions,'Unlock private visit',async()=>{
      const current=panel;
      const result=unlockVisit(visitPacket,code.value.trim(),check.checked);
      code.value='';unlock.disabled=true;
      const data=await result;
      if(current!==panel||!visible())return;
      if(!data||!check.checked){status.textContent='Check the invitation and adult confirmation.';code.focus();return;}
      script=data;since=now();render();
    },'kc-main');
    const update=()=>{unlock.disabled=!code.value.trim()||!check.checked;};
    code.oninput=check.onchange=update;update();
    code.onkeydown=e=>{if(e.key==='Enter')unlock.click();};
    button(actions,'Leave',finish);
    add(panel,'small','Inspired by UNLV’s Kids’ Court School. Independent and unendorsed. This exercise has not been evaluated for use by children.');
  }
  function tools(){
    const cards=add(panel,'div',null,'kc-cards');
    for(const [,title,description] of script.tools){
      const c=add(cards,'div');
      add(c,'strong',title);add(c,'p',description);
    }
  }
  function stand(){
    const q=question();
    head((state.watch?'Observe':'Witness stand')+' · '+(state.at+1)+' of 10');
    const line=state.again?q.simpler:q.text;
    const box=add(panel,'div',null,'kc-line');
    box.setAttribute('aria-live','polite');
    add(box,'b',names[q.who]);box.append(line);
    if(q.objection)add(box,'p','Dara Quill · '+q.objection);
    if(state.reply)add(box,'p','Judge Juniper · '+state.reply);
    if(state.correcting&&!state.reply)add(panel,'p','Take your time. You can make a correction in your own words, away from the device.');
    const actions=bar();
    if(state.reply)choice(actions,q.id==='fix'?'Step down':'Continue','next',true);
    else if(q.ruling)choice(actions,'Wait for the judge','wait',true);
    else if(state.watch)choice(actions,'Watch how Juniper waits','observe',true);
    else {
      if(q.id==='promise'){
        choice(actions,'I promise','promise');
        choice(actions,'I’d rather watch','watch');
      }else{
        if(q.id==='fix'&&!state.correcting)choice(actions,'I want to change something','correct');
        choice(actions,q.id==='fix'?'I’m finished':'I answered off screen','spoken');
        if(q.id!=='fix')choice(actions,'I don’t know','unknown');
        choice(actions,'Pass','pass');
      }
      if(!state.again&&!state.correcting)choice(actions,'I don’t understand','clarify');
    }
    const view=bar();
    button(view,'Hear it again',()=>say(state.reply||[line,q.objection].filter(Boolean).join(' '),state.reply?'juniper':q.who));
    const focus=button(view,stage.focused?'See the whole room':'Look closer',()=>{focus.textContent=stage.focus()?'See the whole room':'Look closer';});
    add(panel,'small','Take as long as you need. No microphone or text entry. Never describe a real event.');
  }
  function render(){
    const body=openPanel('Kids’ Court · Adult review');
    panel=add(body,'section',null,'practice kids-court');
    if(state.stage==='stopped'){
      head('Practice has ended');
      add(panel,'p','Stop the pretend case. Do not ask for details here. Speak privately with a trusted adult or a different safe person if needed.');
      add(panel,'p','Facilitator · Follow your local safeguarding plan and contact the designated lead away from the game. No one has been notified by LawScape.');
      button(bar(),'Close',finish);
    }else if(!script)welcome();
    else {
      const safe=bar();safe.classList.add('kc-safety');
      choice(safe,state.paused?'Resume':'Take a break',state.paused?'resume':'pause');
      button(safe,'End visit',finish);
      choice(safe,'Stop for help','stop');
      if(state.paused){
        head('We can wait.');
        add(panel,'p','Come back to the same place when you want to. You can also end here.');
      }else if(state.stage==='choose'){
        head('Welcome to the pretend courtroom');
        add(panel,'p','Start with a room tour or go straight to a story. You can watch, join in or stop at any time.');
        const a=bar();
        choice(a,'Visit 1 · Meet the court','tour',true);
        choice(a,'Visit 2 · Witness practice','practice',true);
        const review=add(panel,'details');
        add(review,'summary','Facilitator guide');
        add(review,'p','Adults only. For a picture tour, meet each person and finish before the story. For a short demonstration choose Watch. For self-paced practice compare the two stories. Check for confusing words and prompts that suggest an answer.');
        add(review,'p','Identify a safeguarding lead in advance. If a real concern comes up, stop for help and follow your own response plan outside the game.');
      }else if(state.stage==='tour'){
        head('Visit 1 · Find your way around');
        add(panel,'p','From the rear doors, look toward the bench. The jury sits on your left, the witness chair on your right. You can always leave with End visit.');
        const cards=add(panel,'div',null,'kc-cards');
        for(const [name,role,text] of script.people){
          const c=add(cards,'div');add(c,'strong',name);add(c,'small',role);add(c,'p',text);
          button(c,'Hear '+name,()=>say(name+'. '+text));
        }
        choice(bar(),'Try four tools','tools',true);
      }else if(state.stage==='tools'){
        head('Four tools for a witness');tools();
        add(panel,'p','Try it with a pretend envelope. Someone asks what is inside. You haven’t opened it. Practice saying “I don’t know.”');
        const a=bar();choice(a,'Visit the room again','tour');button(a,'Finish tour',finish);
        choice(a,'Visit 2 · Witness practice','practice');
      }else if(state.stage==='prepare'){
        head('Visit 2 · Take your time');
        tools();
        const breath=add(panel,'details');
        add(breath,'summary','Optional quiet moment');
        add(breath,'div',null,'kc-breathe').setAttribute('aria-hidden','true');
        add(breath,'p','Take a slow breath if you like, or just sit quietly. “I can take my time. My job is to tell the truth.”');
        add(panel,'p','Choose a story. Leave out real people and events. You can observe without taking the stand.');
        const a=bar();
        script.stories.forEach((story,i)=>choice(a,story.title,i?'bystander':'owner'));
      }else if(state.stage==='facts'){
        const story=script.stories[state.story];
        head(story.title);
        for(const fact of story.facts)add(panel,'p',fact);
        add(panel,'small','We’ll put the story away before questions begin. Speak offline or pass.');
        const a=bar();
        button(a,'Hear the story',()=>say(story.facts.join(' ')));
        choice(a,'Watch','watch');choice(a,'Take the stand','stand');choice(a,'Other story','practice');
      }else if(state.stage==='stand')stand();
      else {
        head('The witness can step down');
        add(panel,'p','The witness’s part is over. Which tool would you like explained again?');
        tools();
        const a=bar();choice(a,'Review the room','tour');button(a,'Finish and clear',finish);
      }
    }
    body.scrollTop=0;
    panel.querySelector('h3')?.focus({preventScroll:true});
  }
  function open(){
    if(api.busy())return api.toast('Finish or leave the current trial first.');
    end();state=newVisit();since=now();session='private-kids-'+since;render();
  }

  function frame(env, dt) {
    if (!script || !state || env.zone.id !== 'district_court' || !visible()) return null;
    const q = question(), reply = !!state.reply;
    const onStand = state.stage === 'stand' && !state.watch;
    const who = !q || reply || q.who === 'juniper' ? 'juniper' : q.who;
    const scene = {
      session, roles: {}, gallery: [], role: 'witness', judge,
      state: { zone: 'district_court', judge: 'juniper', rev: onStand ? state.at : -1, at: since, witness: onStand ? 'witness' : null,
        turn: !onStand || reply ? null : who === 'quill' ? 'da' : who === 'marsh' ? 'defense' : null },
      cue: { who }, cast: { counsel, witnesses: [
        ...(onStand ? [{ id: 'witness', look: env.player.look, seat: null, aisle: { x: 19, y: 6 }, from: { x: env.player.tileX, y: env.player.tileY } }] : []),
        { id: 'accused', look: accused, seat: { x: 16, y: 9 }, aisle: { x: 16, y: 10 }, delay: 850 },
      ] },
    };
    return stage.frame(scene, { ...env, clock: now }, dt, panel.closest('#panel-inner'));
  }
  return { open, frame, depart: end, get active() { return !!state; }, get visible() { return !!state && visible(); },
    get judge() { return stage.judge; }, get witness() { return stage.witness; } };
}
