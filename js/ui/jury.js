import { Actor } from '../entities/actor.js';
import { causes, jurors, JURY_POOL } from '../data/jury-pool.js';
import { JURY_FOCUS, juryDiscussion, juryWhatIf } from '../data/jury.js';
import { COURT_VERSION } from '../data/mock-court.js';
import { apiFetch } from '../online/client.js';
import { justiceVoice } from '../audio/justice.js';
import { readSpeech, endNarration } from '../audio/voice.js';

function add(parent,tag,text,cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}
function button(parent,label,action) {
  const el = add(parent,'button',label);
  el.type = 'button';
  el.onclick = action;
  return el;
}

function mountWhatIf(parent, turns) {
  const box = add(parent,'fieldset',null,'jury-what-if');
  add(box,'legend','What if? · Local only');
  add(box,'small','Try either fact or both. The closed record and original finding stay unchanged.');
  function option(text) {
    const label = add(box,'label');
    const input = add(label,'input');
    input.type = 'checkbox';
    label.append(text);
    return input;
  }
  const photo = option('A clear photo shows Moneybags pushing the cart through Gate 4.');
  const acknowledgment = option('In a verified message before the crossing, Moneybags acknowledged the spores in this cart.');
  const results = add(box,'div');
  results.setAttribute('aria-live','polite');
  results.setAttribute('aria-atomic','true');
  box.onchange = () => {
    results.replaceChildren();
    if (!photo.checked && !acknowledgment.checked) return;
    const panel = juryWhatIf(turns,{photo:photo.checked, acknowledgment:acknowledgment.checked});
    add(results,'strong','Hypothetical · '+panel[0].finding+' · '+panel.length+' votes');
    for (const seat of panel) {
      const line = add(results,'p');
      add(line,'strong',seat.name+' · '+seat.finding+'. ');
      line.append(seat.response);
    }
  };
}

// Everyone in a shared case receives one discussion, with independent
// playback and paging. No gallery action can change the record or call AI.
export function mountJury(parent,state,{shared,spectator,role,roles,session,client,live:enabled}) {
  if (state.zone !== 'district_court' || state.step !== 'gap') return;
  const host = !shared || (!spectator && role === (roles.da ? 'da' : 'defense'));
  const box = add(parent,'section',null,'mock-jury');
  box.setAttribute('aria-label','Mock Jury');
  add(box,'strong','Mock Jury · Chief Justice Roberts');
  const pane = add(box,'div');
  const status = add(box,'small');
  status.setAttribute('role','status');
  const prediction=add(pane,'select');
  prediction.setAttribute('aria-label','Private prediction');
  for(const text of ['Predict a gap · private','Carrier identity','Knowledge','Both','Neither'])prediction.add(new Option(text));
  function show(jury) {
    const {turns,count,closing,finding,foreperson} = juryDiscussion(state,jury.focus,jury.chair);
    let at = 0;
    function turn() {
      endNarration();
      status.textContent = '';
      pane.replaceChildren();
      const current = turns[at];
      const prompt = current ? current.prompt : closing;
      const model = jury.stub ? 'Test' : jury.chair ? 'Fable 5.2' : 'Scripted';
      add(pane,'small',model+' · '+(current ? 'Juror '+(at+1)+' of '+turns.length+' · '+JURY_FOCUS[current.id] : 'Finding · Gate Rule 4'));
      add(pane,'p','Chief · '+prompt);
      if (current) {
        const exchange=add(pane,'div',null,'jury-exchange');
        if(current.num)portrait(exchange,jurors.get(current.num));
        const reply=add(exchange,'div');
        add(reply,'strong',current.name+' · '+(current.position==null?'Juror':'Seat '+(current.position+1)));
        add(reply,'p',current.response);
        const source=['still','receipt'].includes(current.id)?current.id==='still'?'Exhibit B':'Exhibit A':current.id==='witness'?'Cross-examination':'Gate Rule 4';
        add(reply,'small',source);
        if(at===0)add(pane,'small','First ballot recorded privately. Read each reason before the final count.');
      }
      else {
        add(pane,'strong',finding+' · '+count+' of '+turns.length+' votes');
        if(prediction.selectedIndex>0)add(pane,'p','Your prediction · '+prediction.value+'. Compare it with the two missing links below.');
        if(foreperson)add(pane,'p',foreperson+' · Foreperson · We checked the signature against the photograph and Hem’s account. The receipt identifies a buyer, not the carrier.');
        const ballots=add(pane,'details');
        add(ballots,'summary','Review votes and reasons');
        for(const t of turns)add(ballots,'p',t.name+' · '+(t.initial||t.finding)+' → '+t.finding+' · '+t.response);
        add(pane,'p','The spores crossed the gate. The record leaves both the carrier’s identity and Moneybags’s knowledge unresolved.');
      }
      const nav = add(pane,'nav');
      button(nav,'Hear the Chief',()=>{
        if (!readSpeech(prompt,justiceVoice('scj-109'),{explicitPlayback:true,narration:true}))
          status.textContent = 'Check Character voices and the game volume.';
      });
      button(nav,'Back',()=>{at--;turn();}).disabled = at===0;
      button(nav,current ? (at===turns.length-1 ? 'See finding' : 'Next juror') : 'Replay',()=>{
        at = current ? at+1 : 0;
        turn();
      });
      if(current)button(nav,'Read finding now',()=>{at=turns.length;turn();});
      else mountWhatIf(pane,turns);
    }
    turn();
  }
  if (state.jury) return show(state.jury);
  if (shared)prediction.remove();
  if (!host) {
    add(pane,'p','The host can call nine jurors to discuss this record with the Chief.');
    return;
  }
  const label = add(pane,'label','Which evidence should the Chief start with? ');
  const choice = add(label,'select');
  for (const [id,name] of Object.entries(JURY_FOCUS)) choice.add(new Option(name,id));
  const nav = add(pane,'nav');
  function open(jury) {
    if (!shared) state.jury = jury;
    if (box.isConnected) show(jury);
  }
  const local = button(nav,'Call scripted jury',()=>{
    const focus = choice.value;
    if (!shared) return open({focus,chair:null});
    if (!client?.send('practice',{op:'jury',session,version:COURT_VERSION,focus})) status.textContent = 'Reconnect to call the jury.';
  });
  if (!client || !enabled) return;
  const live = button(nav,'Ask the Chief · 1 question',async()=>{
    live.disabled = local.disabled = choice.disabled = true;
    status.textContent = 'The Chief is reviewing the exhibits…';
    const requestId = crypto.randomUUID();
    const body = {requestId,focus:choice.value,session:shared ? session : null};
    if (!shared) Object.assign(body,{judge:state.judge,moves:state.history.map(m=>m.id)});
    const result = await apiFetch('api/jury',{method:'POST',body,timeoutMs:27000}).catch(()=>null);
    const data = result?.data;
    if (result?.ok && data?.ok && data.requestId === requestId && data.jury) return open(data.jury);
    status.textContent = (data?.code === 'quota' ? 'Daily allowance used.' : 'The live chair is unavailable.')+' You can still use the scripted jury.';
    live.disabled = local.disabled = choice.disabled = false;
  });
  nav.prepend(live);
  add(pane,'small','Only the fictional exhibits and case choices inform this exercise.'+(shared?' Counsel and gallery share one discussion.':''));
}

function portrait(parent,p) {
  const canvas=add(parent,'canvas');
  canvas.width=144;canvas.height=202;canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');ctx.scale(2,2);
  new Actor(0,0,p.look).draw(ctx,36,95,0);
}

export function juryDirectory(parent) {
  const details=add(parent,'details',null,'jury-directory');
  add(details,'summary','Meet the jury pool · 100 NPCs');
  add(details,'p','The clerk draws 15 names without replacement. Nine vote and two stand by. Parties, their teams, witnesses and court officers sit out this case.');
  const input=add(details,'input');
  input.type='search';input.placeholder='Name, number, job or location';input.setAttribute('aria-label',input.placeholder);
  const status=add(details,'small');status.setAttribute('role','status');
  const list=add(details,'div',null,'jury-catalog');
  function update(){
    const q=input.value.toLowerCase().trim();
    list.replaceChildren();
    for(const p of JURY_POOL){
      if(![p.num,p.name,p.job,p.place].join(' ').toLowerCase().includes(q))continue;
      const item=add(list,'article');
      portrait(item,p);
      const text=add(item,'div');
      add(text,'strong',p.name+' · '+p.num);
      add(text,'small',p.job+' · '+p.place);
      add(text,'p',p.check);
    }
    status.textContent=list.childElementCount+' of 100 candidates';
  }
  input.oninput=update;
  details.ontoggle=()=>{if(details.open&&!list.children.length)update();};
}

// Seats always reflect the standard conflict screen. A challenge asks the
// judge to explain the ruling, never to strike a person by preference.
export function mountPanel(parent,state,{host,spectator,act,meet}) {
  const p=state.panel;
  if(!p)return;
  const box=add(parent,'div',null,'jury-roll');
  if(p.adjourned){
    add(box,'strong','Panel incomplete · No finding');
    add(box,'p','Both alternates have served. Fewer than nine remain. Adjourn and start a new hearing.');
    return;
  }
  const opening=state.step==='call';
  const details=add(box,'details');
  details.open=opening;
  add(details,'summary','Mock Jury · 9 voters · '+(p.seats.length-9)+' alternates');
  if(opening)add(details,'p','Tim screened 15 people for conflicts. Review a summons or call Hem to accept the screened panel.');
  const grid=add(details,'div',null,'jury-seats');
  const label=id=>{
    const index=p.seats.indexOf(id);
    return index===-1?p.excused.includes(id)||Object.hasOwn(p.conflicts,id)?'Excused':'Released':index<9?'Seat '+(index+1):'A'+(index-8+p.excused.length);
  };
  const picker=add(details,'select');picker.setAttribute('aria-label','Review a summons');
  for(const id of p.roll)picker.add(new Option(jurors.get(id).name+' · '+label(id),id));
  const card=add(details,'div',null,'jury-profile');
  card.setAttribute('aria-live','polite');
  const inspect=id=>{
    picker.value=id;
    [...grid.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
    card.replaceChildren();
    const person=jurors.get(id);
    const issue=causes[p.conflicts[id]];
    add(card,'strong',person.name+' · '+person.num);
    add(card,'small',person.job+' · '+person.place);
    add(card,'p','Counsel · '+person.check);
    add(card,'p',person.name+' · '+(issue?issue[1]:'No. I can decide from the admitted evidence alone.'));
    const follow=add(card,'details');
    add(follow,'summary','Follow up on impartiality');
    add(follow,'p','Can you put aside any personal ties, outside information or expectations and decide only from what you hear?');
    add(follow,'p',issue?'I need to tell the judge about that connection before we go on.':'Yes. My work gives me no special knowledge of this crossing.');
    const r=p.rulings.find(entry=>entry.id===id);
    if(r){
      add(card,'p',(r.side==='da'?'Prosecution':'Defense')+' · '+causes[r.reason][0]+'. '+(r.reason===p.conflicts[id]?'Sustained.':'That ground was not established.'));
    }
    if(!spectator&&opening&&!r){
      const select=add(card,'select');select.setAttribute('aria-label','Ground for challenge');
      causes.forEach(([why],i)=>select.add(new Option(why,i)));
      button(card,'Challenge for cause',()=>act(id+'-'+select.value));
    }
    add(card,'small','Screening · '+(issue?issue[2]:p.excused.includes(id)?'Excused after a late disclosure.':'No initial conflict. Seat in draw order if needed.'));
  };
  picker.onchange=()=>{inspect(picker.value);meet(picker.value);};
  for(const id of p.seats){
    const person=jurors.get(id);
    const b=button(grid,'',()=>{inspect(id);meet(id);});b.dataset.id=id;
    b.title=person.name+' · '+person.job;
    portrait(b,person);
    add(b,'small',label(id));add(b,'span',person.name);
  }
  inspect(p.rulings.at(-1)?.id||p.seats[0]);
  if(p.rulings.length){
    const decisions=add(details,'details');
    add(decisions,'summary','Cause rulings · '+p.rulings.length);
    for(const r of p.rulings)add(decisions,'p',jurors.get(r.id).name+' · '+causes[r.reason][0]+' · '+(p.conflicts[r.id]===r.reason?'Sustained':'Denied'));
  }
  if(!opening&&host){
    const late=add(details,'details');
    add(late,'summary','Practice a late conflict');
    add(late,'p','A juror reports a previously unknown financial interest. '+(p.seats.length>9?'The next alternate will replace them. Discussion starts over.':'No alternates remain. This will halt the hearing.'));
    button(late,p.seats.length>9?'Simulate late disclosure':'Simulate loss of quorum',()=>act('alternate'));
  }
  if(p.excused.length)add(box,'small','Late disclosure · '+p.excused.map(id=>jurors.get(id).name).join(', ')+' excused. '+p.excused.length+' alternate(s) promoted.');
}
