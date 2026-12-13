import { OBJECTIONS } from '../data/deposition.js';
import { depositionFile,depositionFiles,currentQuestion,depositionRoles,depositionRules,objectionKeys,questionEntries,openingEntries,exhibitsIntroduced,REPORTER_LINES,depositionSummary } from '../deposition.js';
import { sceneFor,sceneDuration,rewardLine,clockLabel,summaryText } from '../deposition-scene.js';
import { DEPOSITION_OBJECTION_MS,dayKey } from '../data/work.js';
import { showDialogueTimer,hideDialogueTimer } from './dialogue.js';
import { reviewGroups } from '../deposition-ledger.js';

export const WHO={examiner:'Opposing counsel',defender:'Opposing counsel',witness:'Witness',reporter:'Court reporter',you:'You',note:'For the record'};

export function callFeedback(r){
  const expected=OBJECTIONS[r.key]?.label;
  if(r.resolution)return ['neutral',r.resolution==='withdraw'?'Rephrase the question':'Ruling recorded'];
  if(r.call==='ask')return r.objection?['error','✕ Objection drawn · '+expected+'. Try one fact at a time.']:['correct','✓ Clean question'];
  if(r.result==='correct')return ['correct','✓ Correct objection · '+expected];
  if(r.result==='missed')return ['error','✕ Missed objection · '+(r.call==='timeout'?'Time expired · ':'')+expected];
  if(r.result==='wrong')return ['error',expected?'✕ Wrong ground · '+OBJECTIONS[r.call].label+' → '+expected:'✕ Unnecessary objection · Let the witness answer'];
  return r.call==='timeout'?['neutral','Time expired · No objection needed']:['correct','✓ Correct · No objection needed'];
}

export function createDepositionScene({act,showDialogue,hideDialogue,say,clearScene,buildNpcs,sfx,openTranscript,onDisbarred,getState,now,sit,stand,music,getRules,setRules,getFile,setFile,entrance}){
  const session=()=>getState().deposition;
  const live=()=>!!session()&&!session().done;
  const choice=(label,fn)=>({label,fn});
  let clock=null,wait=null,busy=false,generation=0,askedAt=0,ready=false;
  const log=()=>session()?.transcript||[];
  const controls=()=>({run:session()?.run,revision:session()?.revision});
  const box=()=>document.getElementById('dialogue');
  function clear(){
    clearTimeout(clock);clearTimeout(wait);clock=wait=null;
    clearScene();hideDialogueTimer();delete box().dataset.feedback;
  }
  function cancel(){
    generation++;busy=false;ready=false;clear();stand(false);music(false);
  }
  function quit(){
    clear();generation++;ready=false;hideDialogue();stand();music(false);
    return act({type:'deposition_quit',...controls()}).finally(buildNpcs);
  }
  function readBack(back){
    clear();openTranscript(log(),back,{session:session(),exhibits:exhibitsIntroduced(session())});
  }
  function chooseFile(){
    showDialogue({name:'Choose a file',text:'Select a matter to see the witnesses and choose a side. Earn 100 gold per correct decision, including repeat practice.',
      choices:[...depositionFiles().map(f=>choice((getFile()===f.id?'★ ':'')+f.caption+' · '+f.defendWitness+' / '+f.takeWitness,()=>{
        setFile(f.id);setup('defend');
      })),choice('Cancel',hideDialogue)]});
  }
  function setup(mode){
    const f=depositionFile(getFile()),rules=depositionRules(getRules());
    const next=rules.id==='federal'?'california':'federal';
    const repeat=Object.entries(getState().depositionPaid).some(([k,v])=>v===dayKey(now())&&k.endsWith(':'+mode));
    showDialogue({name:f.caption,text:f.summary+' '+rules.label+' · '+(repeat?'Practice · No Ethics loss.':'Wrong objections or flawed questions cost 1 Ethics.')+' Correct calls and clean questions earn 100 gold. Marking alone earns nothing.',
      choices:[choice((mode==='defend'?'✓ ':'')+'Defend '+f.defend.witness.name,()=>setup('defend')),
        choice((mode==='take'?'✓ ':'')+'Take testimony from '+f.take.witness.name,()=>setup('take')),
        choice('Switch to '+depositionRules(next).label,()=>{setRules(next);setup(mode);}),
        choice('Begin',()=>begin(mode)),choice('Choose another file',chooseFile),choice('Cancel',hideDialogue)]});
  }
  async function begin(mode){
    const token=++generation;
    await act({type:'deposition_start',file:getFile(),mode,jurisdiction:getRules()});
    if(token!==generation)return;
    buildNpcs();sit();music(true);
    let arrived=false;
    const seated=()=>{
      if(arrived||token!==generation)return;
      arrived=true;buildNpcs();
      const lines=sceneFor(openingEntries(session()));
      const duration=say(lines)??sceneDuration(lines);
      showDialogue({name:'S.T.E.N.O. · On the record',text:openingEntries(session())[0].text,choices:[choice('First question',prompt),choice('Take a break',pause)]});
      wait=setTimeout(prompt,duration+100);
    };
    showDialogue({name:'Conference room',text:'The parties are taking their seats.',choices:[choice('Skip entrance',seated)]});
    entrance(seated);
  }
  async function stage(op){
    const token=generation;
    await act({type:'deposition_stage',op,...controls()});
    if(token!==generation)return false;
    return true;
  }
  async function pause(){
    clear();music(false);
    if(!await stage('pause'))return;
    say(sceneFor([{who:'reporter',text:'Off the record.'}]));
    breakMenu();
  }
  function breakMenu(){
    showDialogue({name:'S.T.E.N.O. · Off the record.',text:'Your place is saved.'+(session().mode==='defend'?' '+clockLabel(session().remaining)+' remaining.':'')+' The firm clock continues online.',
      choices:[choice('Resume deposition',()=>prompt(true)),choice('End deposition',quit)]});
  }
  function open(){
    if(!live())return chooseFile();
    buildNpcs();sit();
    if(session().paused)return breakMenu();
    return prompt();
  }
  function timer(s){
    const name=document.getElementById('dialogue-name'),base=name.textContent;
    const tick=()=>{
      const left=s.deadline-now();
      if(left<=0){step({type:'deposition_answer',choice:'timeout'});return;}
      const label=base+' · '+clockLabel(left);
      if(name.textContent!==label)name.textContent=label;
      showDialogueTimer(left/DEPOSITION_OBJECTION_MS);clock=setTimeout(tick,Math.min(left,100));
    };
    tick();
  }
  async function prompt(resume=false){
    clear();
    if(!session())return;
    if(session().done)return finish();
    document.querySelector('.exhibit-reader[open]')?.close();
    if(!await stage(resume?'resume':'ready'))return;
    ready=true;sit();music(true);
    const s=session(),roles=depositionRoles(s),q=currentQuestion(s),f=depositionFile(s.id);
    const extra=[choice('Take a break',pause),choice('End deposition',quit)];
    const back=resume?[{who:'reporter',text:'Back on the record.'}]:[];
    askedAt=now();
    if(s.mode==='defend'){
      const entries=questionEntries(s);
      say(sceneFor([...back,...(resume?[]:entries)]));
      showDialogue({name:roles.counsel.name+' · Q'+(s.turn+1)+' of '+f.defend.turns.length+' · '+depositionRules(s.jurisdiction).short,
        text:entries.filter(e=>e.who==='examiner').map(e=>e.text).join(' '),choices:[...objectionKeys(s).map(k=>choice(OBJECTIONS[k].label,()=>step({type:'deposition_answer',choice:k}))),
          choice('No objection — let the witness answer',()=>step({type:'deposition_answer',choice:'none'})),...extra]});
      timer(s);return;
    }
    if(resume)say(sceneFor(back));
    if(s.pending){
      const flaw=s.pending.flaw;
      showDialogue({name:roles.counsel.name+' · '+OBJECTIONS[flaw].short,text:OBJECTIONS[flaw].note,
        choices:[choice('Withdraw and rephrase',()=>step({type:'deposition_resolve',how:'withdraw'})),
          choice(flaw==='privilege'?'Insist on an answer':'Proceed with the question',()=>step({type:'deposition_resolve',how:'proceed'})),...extra]});
    }else showDialogue({name:'Topic '+(s.turn+1)+' · '+q.topic,text:'Choose a question for '+roles.witness.name+'.',
      choices:[...q.options.map(o=>choice(o.text,()=>step({type:'deposition_ask',option:o.index}))),...extra]});
  }
  async function step(action){
    if(busy||!ready||!live())return;
    ready=false;busy=true;clear();
    const token=generation,s=session(),skip=s.mode==='defend'?questionEntries(s).length:0;
    const question=s.mode==='defend'?currentQuestion(s).q:currentQuestion(s).options.find(o=>o.index===action.option)?.text;
    showDialogue({name:'S.T.E.N.O.',text:'Recording your call…',choices:[choice('Recording…',()=>{})]});
    try{
      const {result:r}=await act({...action,...controls(),ms:now()-askedAt});
      if(token!==generation)return;
      if(r.disbarred){cancel();onDisbarred(r);return;}
      const [tone,title]=callFeedback(r);
      showDialogue({name:title,text:[question,rewardLine(r),r.why].filter(Boolean).join(' '),
        choices:[choice(r.done?'Off the record':r.pending?'Answer the objection':'Next question',()=>prompt()),
          ...r.done?[]:[choice('Take a break',pause)],choice('Read the transcript',()=>readBack(prompt))]});
      box().dataset.feedback=tone;
      if(r.earned)sfx('coin');else if(tone==='error')sfx('gavel');
      wait=setTimeout(()=>say(sceneFor(r.entries,{skip})),180);
    }catch(e){
      if(token===generation)showDialogue({name:'S.T.E.N.O.',text:e.message,choices:[choice('Return to the record',open)]});
    }finally{busy=false;}
  }
  function finish(){
    const s=session();music(false);stand();buildNpcs();
    const summary=summaryText(s,depositionSummary(s),s.totals);
    const groups=reviewGroups({entries:getState().depositionLedger.filter(e=>e.run===s.run)});
    showDialogue({name:'Off the record',text:summary+' Objections to review · '+(groups.map(g=>g.title+' × '+g.items.length).join(', ')||'None'),
      choices:[choice('Review objections and transcript',()=>readBack(finish)),choice('Close the file',quit)]});
  }
  return {open,resume:prompt,pause,cancel,quit,transcript:()=>readBack(()=>{}),active:live,timed:()=>clock!==null,get log(){return log();},WHO};
}
