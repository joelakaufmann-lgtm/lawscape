import { jurors, journalId, seatChange } from '../data/jury-pool.js';
import { DISTRICT_VISITORS } from '../data/mars-court.js';
import { judges } from '../data/district-trial.js';
import { COURT_VERSION, mockPlaces, courtRoles, roleLabels, newPractice, mockTurn, minutesOfCase, exhibits, decide, suggestMove } from '../data/mock-court.js';
import { trialStage } from './trial-stage.js';
import { mountJury, mountPanel, juryDirectory } from './jury.js';
import { now } from '../clock.js';
import { readSpeech, endNarration } from '../audio/voice.js';
import { justiceVoice } from '../audio/justice.js';
import { Actor } from '../entities/actor.js';

function add(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  parent.append(node);return node;
}
function button(parent,text,fn){
  const b=add(parent,'button',text);b.type='button';b.onclick=fn;return b;
}
function gateImage(box){
  const canvas=add(box,'canvas');canvas.width=360;canvas.height=128;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Gate 4 camera reconstruction. Hood obscures face. Cart carries folded blue cloth.');
  const c=canvas.getContext('2d');
  c.fillStyle='#142735';c.fillRect(0,0,360,128);
  c.fillStyle='#60727a';c.fillRect(0,99,360,29);c.fillRect(265,0,12,100);
  c.fillStyle='#0d1620';c.beginPath();c.arc(104,36,18,0,Math.PI*2);c.fill();
  c.fillRect(90,42,29,57);c.fillRect(115,53,39,9);c.fillRect(143,78,94,7);
  for(const x of [163,220]){c.beginPath();c.arc(x,91,10,0,Math.PI*2);c.fill();}
  for(let y=0;y<3;y++){c.fillStyle=['#6388bb','#4472a1','#81add1'][y];c.fillRect(147,48+y*10,86,9);}
  c.fillStyle='#e0ede7';c.font='12px monospace';c.fillText('GATE 04    •    RECONSTRUCTION',10,16);
}
const names={preet_bharara:'District Attorney',john_adams:'Defense Counsel',tailor:'Hem',moneybags:'Mr. Moneybags',pix:'P.I.X.',linda:'Linda Firestone',derek_balam:'Derek Balam',depo_reporter:'Reporter',bench:'Mars bench'};

// Use only the scripted caption. Drafts, answers and jury discussions are
// outside the automatic reader.
function playLine(node,volume) {
  if (!volume) return false;
  const id = node.justiceId || (node.who.startsWith('scj-') ? node.who : null);
  const persona = id ? justiceVoice(id) : {key:node.who, robot:node.who==='pix',
    gender:['linda','depo_reporter'].includes(node.who)?'female':'male'};
  return readSpeech(node.line, {...persona,volume},{explicitPlayback:true,narration:true});
}

export function createDistrictTrial(openPanel,close,api){
  const stage=trialStage(), local=new Map();
  let shared=null, floor=null, panel=null, pending=false, compact=false, caption=true, volume=.85;
  let jury=null;
  const current=()=>shared?.state.zone===api.zone()?shared:local.get(api.zone());
  const visitor=id=>DISTRICT_VISITORS.find(j=>j.justiceId===id);
  const visible=()=>panel?.isConnected&&!panel.closest('#panel')?.classList.contains('hidden');
  function depart(){shared=floor=panel=jury=null;pending=false;stage.clear();}
  function reset(){local.clear();depart();}
  function send(op,payload={}){
    const client=api.client();
    if(!client?.send('practice',{op,version:COURT_VERSION,session:shared?.session,rev:shared?.state.rev,...payload})){
      api.toast('Reconnect to the firm to continue.');return;
    }
    pending=true;
  }
  function receive(msg){
    if(msg.zone!==api.zone())return;
    if(msg.t==='court_floor'){
      const before=!!floor;
      floor=msg.closed?null:{...msg,judge:visitor(msg.state.judge)};
      if(before!==!!floor)api.refreshStations();
      if(!floor&&!current())stage.clear();
      return;
    }
    pending=false;
    if(msg.error){
      if(shared&&/expired|No active|Rejoin/.test(msg.error)){shared=null;stage.clear();api.refreshStations();if(visible())open();}
      if(visible()){
        const status=panel.querySelector('.practice-error')||add(panel.querySelector('.practice-top'),'span',null,'practice-error');
        status.setAttribute('role','status');status.textContent=msg.error;
      }else api.toast(msg.error);
      return;
    }
    if(msg.closed){
      const dismiss=shared&&visible();
      shared=null;stage.clear();api.refreshStations();
      if(dismiss)close();
      return;
    }
    if(msg.state?.version!==COURT_VERSION)return api.toast('Reload to update the hearing.');
    const redraw=!shared||visible(), first=!shared;
    floor=null;
    shared={...msg,judge:visitor(msg.state.judge),cue:mockTurn(msg.state)};
    if(first)api.refreshStations();
    if(redraw)present(shared);
  }
  function start(zone,judge){
    const state=newPractice(zone,judge,now());
    const file={state,judge:visitor(judge),gallery:[],session:'private-'+now(),roles:{},role:districtRole(state)};
    local.set(zone,file);stage.clear();api.refreshStations();present(file);
  }
  function districtRole(state){return mockTurn(state).turn||courtRoles[state.zone][0];}
  function invite(person){
    if(current())return present(current());
    start('district_court',person.justiceId);
  }
  function open(){
    const zone=api.zone(),district=zone==='district_court';
    const existing=current();
    if(existing){
      if(district&&shared)send('resume');
      return present(existing);
    }
    const body=openPanel(district?floor?'Join trial':'Select judge':'Oral argument');
    const box=add(body,'section',null,'npc-panel');
    add(box,'strong',mockPlaces[zone]);
    add(box,'p',district?floor?'Tim Tungsten · '+floor.judge.name+' is presiding. Take an open seat below or start a private rehearsal.':
      'Mock Jury · 9 voting jurors and 2 alternates. Choose a visiting judge. Question Hem and Mr. Moneybags and weigh the Gate 4 exhibits.':
      'Interview P.I.X. and argue a robot taxi crash. Represent Rosa Vega or join Linda Firestone for Movemo. Private practice lets you play both sides.');
    const firm=!!api.client(),bar=add(box,'nav',null,'npc-actions');
    if(firm){
      const seat=floor?courtRoles[zone].find(role=>!floor.roles[role]):courtRoles[zone][1];
      if(seat)button(bar,'Join as '+roleLabels[seat],()=>send('join'));
      button(bar,'Watch from gallery',()=>send('watch'));
      add(box,'small',district?'Hosting shows the trial on the courtroom floor. Join the gallery for live captions and the transcript. A disconnected attorney’s seat is reserved for 30 seconds.':
        'Hosting shares the scripted record and your avatar with participants. A co-counsel seat stays reserved for 30 seconds after disconnect.');
    }
    if(district){
      juryDirectory(box);
      const grid=add(box,'div',null,'district-grid');
      for(const person of DISTRICT_VISITORS){
        const row=add(grid,'article',null,'npc-card'),pic=add(row,'canvas');
        pic.width=84;pic.height=108;
        new Actor(0,0,person.look).draw(pic.getContext('2d'),42,99,0);
        add(row,'strong',person.name);add(row,'p',judges[person.justiceId]);
        button(row,'Private practice',()=>invite(person));
        if(firm&&!floor)button(row,'Host shared case',()=>send('host',{judge:person.justiceId}));
      }
    }else{
      button(bar,'Private practice',()=>start(zone));
      if(firm)button(bar,'Host as Vega',()=>send('host'));
      add(box,'small','Practice clock · 90 seconds per side. You can reserve 20 seconds. The first 15 seconds belong to counsel. Once time expires, finish the pending answer.');
    }
  }
  function present(file){
    const s=file.state, node=mockTurn(s), online=file===shared, spectator=file.role==='watch';
    const district=s.zone==='district_court';
    const same=visible()&&panel.dataset.session===file.session&&+panel.dataset.rev===s.rev;
    const scroll=same?panel.parentElement.scrollTop:0;
    // Joining the gallery or reconnecting can refresh the same turn.
    // Preserve its voice instead of stopping and restarting the line.
    const body=same?panel.parentElement:openPanel(mockPlaces[s.zone]);
    if(same)panel.remove();
    file.cue=node;
    // Only participants who hear a character in an exchange make a journal entry.
    if(!spectator&&node.who!=='bench'&&node.who!=='depo_reporter')api.remember(node.who);
    panel=add(body,'section',null,'practice');
    panel.dataset.session=file.session;
    panel.dataset.rev=s.rev;
    if(district)add(panel,'small','Tim Tungsten · District Clerk  /  '+(online?'Gallery · '+file.gallery.filter(Boolean).length+' of 8':'Private hearing'),'practice-clerk');
    const top=add(panel,'div',null,'practice-top');
    add(top,'strong',(online?roleLabels[file.role]:'Private')+' · '+node.stage);
    const timer=add(top,'output',null,'practice-clock');
    timer.setAttribute('aria-label','Argument time');
    const view=button(top,stage.focused?'Return to room':'Focus speaker',()=>{view.textContent=stage.focus()?'Return to room':'Focus speaker';});
    button(top,'Skip walk',stage.skip);
    const collapse=button(top,compact?'Show details':'Hide details',()=>{compact=!compact;collapse.textContent=compact?'Show details':'Hide details';main.hidden=compact;});
    if(district)button(top,'Walk around',close);
    const speaker=names[node.who]||file.judge?.name||'Court';
    const minutes=minutesOfCase(s);
    const captions=add(panel,'div');
    if(district&&minutes.length){
      const last=minutes.at(-1);
      add(captions,'p',roleLabels[last.turn]+' · '+last.answer,'practice-previous');
    }
    add(captions,'p',speaker+' · '+node.line,'practice-line');
    captions.setAttribute('aria-live','polite');
    captions.hidden=!caption&&spectator;
    if(spectator){
      const toggle=button(top,'Captions',()=>{caption=!caption;captions.hidden=!caption;toggle.setAttribute('aria-pressed',caption);});
      toggle.setAttribute('aria-pressed',caption);
    }
    const main=add(panel,'div');main.hidden=compact;
    add(main,'p',node.prompt);
    if(district)mountPanel(main,s,{
      host:!online||!spectator&&file.role===(file.roles.da?'da':'defense'),spectator,
      meet(id){if(!spectator)api.remember(journalId(jurors.get(id)));},
      act(move){
        if(online){if(!pending)send('panel',{move});return;}
        const next=seatChange(s,move,file.role,now());
        if(next){file.state=next;present(file);}
      },
    });
    if(district&&s.step==='gap'&&!s.panel?.adjourned){
      const key=JSON.stringify([file.session,s.rev,s.jury?null:file.roles,s.jury]);
      if(jury?.key!==key){
        jury={key,element:document.createElement('section')};
        mountJury(jury.element,s,{shared:online,spectator,role:file.role,roles:file.roles,session:file.session,client:api.client(),live:api.liveChief?.()});
      }
      main.append(jury.element);
    }
    const choices=add(main,'div',null,'practice-choices');
    if(s.panel?.adjourned){choices.hidden=true;}else if(node.turn&&(!online||node.turn===file.role)){
      for(const [id,label] of node.options){
        const choice=button(choices,label,()=>{
          if(online){if(!pending)send('move',{move:id});return;}
          const next=decide(s,node.turn,s.rev,id,now());
          if(!next)return;
          file.state=next;file.role=districtRole(next);present(file);
        });
        choice.dataset.move=id;
      }
      if(s.zone==='courtroom'&&node.options.length>1){
        const text=add(main,'details');add(text,'summary','Try your own wording · stays on this device');
        const input=add(text,'input');input.maxLength=350;input.placeholder='Draft a response';input.setAttribute('aria-label',input.placeholder);
        const message=add(text,'small');
        input.oninput=()=>{
          const suggestion=suggestMove(input.value,node.options);
          for(const b of choices.children)b.classList.toggle('suggested',b.dataset.move===suggestion);
          message.textContent=suggestion?'Closest move highlighted. Select it to confirm.':'Choose the move you mean above.';
        };
      }
    }else if(node.turn){
      add(choices,'span','Waiting for '+roleLabels[node.turn]+(file.away[node.turn]?' · seat reserved':''));
      if(!spectator&&!file.roles[node.turn])button(choices,'Use scripted counsel for this turn',()=>send('substitute'));
    }
    const controls=add(main,'div',null,'practice-top');
    {
      const replay=button(controls,'Replay line',()=>{
        const ok=playLine(node,volume);
        replay.textContent=ok?'Replay line':'Enable voices and volume';
      });
      if(!same)playLine(node,volume);
      const level=add(controls,'input');
      level.type='range';level.min=0;level.max=1;level.step=.05;level.value=volume;
      level.setAttribute('aria-label','My playback volume');
      level.oninput=()=>{volume=+level.value;if(!volume)endNarration();};
    }
    const facts=add(main,'details');add(facts,'summary',s.sealed?'Sealed record · Rule 12 and exhibits':'Rule and exhibits');
    for(const [key,[label,text]] of Object.entries(exhibits(s.zone))){
      add(facts,'p',label+' · '+text);
      if(key==='B'&&s.zone==='district_court')gateImage(facts);
    }
    if(district&&s.step==='gap'){
      const notebook=add(main,'details');
      add(notebook,'summary','Evidence notebook · Admitted and excluded');
      add(notebook,'p','Admitted · Receipt for cloth, hooded carrier, Hem’s view of a red seal, defendant’s denial and Customs findings.');
      const excluded={leading:'Identity supplied by counsel',story:'Speculation about intent',attack:'Attack on wealth'};
      const out=s.history.map(m=>excluded[m.step]).filter(Boolean);
      add(notebook,'p','Excluded · '+(out.join(' · ')||'No sustained objections on this path.'));
    }
    const record=add(main,'details');add(record,'summary',(s.zone==='district_court'?'Copperfield’s notes':'Transcript')+' · '+minutes.length+' moves');
    for(const entry of minutes){
      add(record,'p',entry.stage+' · '+entry.line);
      add(record,'strong',roleLabels[entry.turn]+' · '+entry.answer);
      if(!spectator&&entry.note&&(!online||entry.turn===file.role))add(record,'p','Coaching · '+entry.note);
    }
    record.open=!node.turn;
    if(!node.turn&&!s.panel?.adjourned){
      add(controls,'strong','Record closed · Review the hearing below');
    }
    if(!district)button(controls,'View courtroom',close);
    if(online)button(controls,'Leave hearing',()=>send('leave'));
    if(!online||!spectator&&(!file.roles[courtRoles[s.zone][0]]||file.role===courtRoles[s.zone][0])){
      button(controls,'Adjourn',()=>{
        if(online)return send('end');
        local.delete(s.zone);stage.clear();api.refreshStations();close();
      });
    }
    add(main,'small','Fictional exercise · Ungraded · '+(online?'Shared scripted moves':'Private practice'));
    body.scrollTop=scroll;
  }
  function frame(env,dt){
    env.view.trialFrame=null;
    const district=env.zone.id==='district_court';
    if(!district&&env.zone.id!=='courtroom')return null;
    const scene=current()||floor;
    const active=visible();
    if(!scene||scene.state.zone!==env.zone.id||!active&&!district)return null;
    const s=scene.state;
    if(active&&s.deadline){
      const clock=panel.querySelector('output');
      const seconds=Math.ceil((s.deadline-now())/1000);
      const light=seconds<=0?'Red light · finish answer':seconds+'s'+(['rule','ruleM'].includes(s.step)&&now()-s.at<15000?' · opening':'')+(s.reserve&&s.step!=='reply'&&s.step!=='rebut'?' · 20s reserved':'');
      if(clock.textContent!==light)clock.textContent=light;
    }
    return stage.frame(scene,{...env,clock:now},dt,active?panel.closest('#panel-inner'):null);
  }
  return {open,invite,reset,receive,frame,atTable:()=>null,
    resume(){pending=false;if(shared&&api.zone()===shared.state.zone){
      send(shared.role==='watch'?'watch':'resume');
      if(!visible()&&api.zone()==='district_court')send('roam');
    }},
    roam(){if(shared&&visible()&&api.zone()==='district_court')send('roam');},
    watch(){if(floor&&!current())send('watch');else open();},
    get watchable(){return !!floor&&!current();},
    get active(){return !!current();},
    depart,
    get onDuty(){return local.get('district_court')?.state.panel?.seats||[];},
    get reserved(){return local.get('district_court')?.judge?.justiceId;},
    get judge(){return stage.judge;},get witness(){return stage.witness;}};
}
