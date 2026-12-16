import { OBJECTIONS } from '../data/deposition.js';
import { depositionRules, effectiveFlaw } from '../deposition.js';
import { rewardLine } from '../deposition-scene.js';

const guide = {
  vague: ['Vague or ambiguous','Which person, time or distance is unclear?', 'Was it nearby?'],
  compound: ['Compound','Could the two parts have different answers?', 'Did you see the truck and call the driver?'],
  argumentative: ['Argumentative','Does counsel argue a conclusion?', 'You expect us to believe that?'],
  form: ['Form','Look for a vague, compound or argumentative question.', 'Did you sign and deliver both forms?'],
  foundation: ['Lacks foundation','Has the witness seen the document or explained how they know?', 'What does the receipt say? (No receipt has been shown.)'],
  speculation: ['Calls for speculation','Would the witness have to guess?', 'Why did the stranger take that route?'],
  mischaracterizes: ['Misstates testimony','Did the question change an earlier answer?', 'You said it was red, correct? (The witness said blue.)'],
  privilege: ['Privilege','Does the question seek confidential legal advice?', 'What did your lawyer advise you in private?'],
  none: ['No objection','Can the witness answer from personal knowledge?', 'What did you see when you opened the door?'],
};
export function callLabel(key) {
  return guide[key || 'none']?.[0] || OBJECTIONS[key]?.short || key;
}
const append=(parent,tag,text)=>{
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
};

export function reviewObjections(jurisdiction,back){
  const rules=depositionRules(jurisdiction), sheet=document.createElement('dialog');
  sheet.className='objection-sheet';
  sheet.setAttribute('aria-label','Review file · Objections');
  append(sheet,'small','CONFERENCE ROOM   /   '+rules.short);
  append(sheet,'h2','Review file · Objections');
  append(sheet,'p',rules.formGeneric?'In this exercise, use Form for vague, compound or argumentative questions.':'In this exercise, name the specific defect in the question.');
  const list=append(sheet,'dl','');
  for(const key of [...rules.keys,'none']){
    const [type,clue,example]=guide[key];
    const entry=append(list,'div','');
    append(entry,'dt',type);
    const description=append(entry,'dd',clue);
    append(description,'em',example);
  }
  append(sheet,'p',rules.sources);
  append(sheet,'button',back?'Return to table':'Close file').onclick=()=>sheet.close();
  sheet.onclose=()=>{sheet.remove();back?.();};
  document.body.append(sheet);
  sheet.showModal();
}

export function callReview(result,question,session,option) {
  const expected=callLabel(result.key);
  const prompt=question.options?.find(item=>item.index===option);
  const clean=question.options?.find(item=>!effectiveFlaw(item,session) && !item.marks)
    || question.options?.find(item=>!effectiveFlaw(item,session));
  let chosen=result.call==='timeout'?'Time expired':callLabel(result.call);
  let answer=expected;
  let why=question.why || prompt?.why || result.why;
  if(result.call==='ask'){
    chosen=prompt?.text;
    answer=result.objection?expected:result.marked?'Exhibit marked':'Clean question';
    if(prompt?.needs && !result.objection)why='You handed the marked exhibit to the witness before asking about its contents.';
    if(result.objection && clean)why=(prompt?.why || result.why || '')+' Try asking “'+clean.text+'”';
    why ||= result.marked?'The exhibit is now before the witness.':'This question lets the witness answer from what they know.';
  }else if(result.resolution){
    chosen=result.resolution==='withdraw'?'Withdraw and rephrase':'Proceed';
    answer='Withdraw and rephrase';
    why=callLabel(session.pending?.flaw)+' · '+(OBJECTIONS[session.pending?.flaw]?.note || '');
    if(clean)why+=' Try asking “'+clean.text+'”';
  }else if(question.rephrase && result.key)why=(question.why || why)+' Try “'+question.rephrase+'”';
  return [['Your call',chosen],['Correct call',answer],['Why',why || OBJECTIONS[result.key]?.note || 'Let the witness answer.'],['Result',rewardLine(result)]];
}

// The table owns the bottom strip only during the exercise. Keep action
// buttons separate from the numbered answers and move focus out of chat.
export function tableDialogue(show,options) {
  const {tools=[],review,countdown,numbered=false,...rest}=options;
  show(rest);
  const panel=document.getElementById('dialogue');
  panel.dataset.table=numbered?'question':'stage';
  const actions=append(panel,'div','');
  actions.className='table-actions';
  if(countdown){
    actions.classList.add('table-timed');
    const counter=append(actions,'span',countdown);
    counter.className='table-clock';
    counter.setAttribute('role','timer');
    counter.setAttribute('aria-live','off');
    counter.setAttribute('aria-label','Time left');
  }
  for(const tool of tools){
    const button=append(actions,'button',tool.label);
    if(tool.pauseTimer){
      button.className='table-pause';
      button.setAttribute('aria-keyshortcuts','Escape');
      button.title='Pause timer (Esc)';
      append(button,'kbd','Esc').setAttribute('aria-hidden','true');
    }
    button.onclick=()=>tool.fn();
  }
  if(review){
    const text=document.getElementById('dialogue-text');
    text.replaceChildren();
    const dl=append(text,'dl','');
    for(const [label,value] of review){
      const group=append(dl,'div','');
      append(group,'dt',label);
      append(group,'dd',value);
    }
  }
  const buttons=panel.querySelectorAll('#dialogue-choices button');
  if(numbered)buttons.forEach((button,i)=>{
    const key=document.createElement('kbd');
    key.textContent=i+1;
    key.setAttribute('aria-hidden','true');
    button.prepend(key);
    button.dataset.answer=i+1;
  });
  panel.scrollTop=0;
  document.getElementById('dialogue-text').scrollTop=0;
  buttons[0]?.focus({preventScroll:true});
}
