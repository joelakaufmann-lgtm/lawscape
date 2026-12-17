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
    add(results,'small','Scripted responses · Hypothetical finding');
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
  box.setAttribute('aria-label','Simulated jury');
  add(box,'strong','Simulated jury · Chief Justice Roberts');
  const pane = add(box,'div');
  const status = add(box,'small');
  status.setAttribute('role','status');
  function show(jury) {
    const {turns,count,closing} = juryDiscussion(state,jury.focus,jury.chair);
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
      if (current) add(pane,'p',current.name+' · '+current.response);
      else {
        add(pane,'strong',count+' of '+turns.length+' jurors found the charge unproved.');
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
      if (!current) mountWhatIf(pane,turns);
    }
    turn();
  }
  if (state.jury) return show(state.jury);
  if (!host) {
    add(pane,'p','The host can call four jurors to discuss this record with the Chief.');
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
