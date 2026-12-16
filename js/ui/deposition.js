import { callLabel, callReview, reviewObjections, tableDialogue } from './table.js';
import { OBJECTIONS } from '../data/deposition.js';
import { depositionFile,depositionFiles,currentQuestion,depositionRoles,depositionRules,objectionKeys,questionEntries,openingEntries,exhibitsIntroduced,REPORTER_LINES,depositionSummary } from '../deposition.js';
import { sceneFor,clockLabel,summaryText } from '../deposition-scene.js';
import { DEPOSITION_OBJECTION_MS,dayKey } from '../data/work.js';
import { showDialogueTimer,hideDialogueTimer } from './dialogue.js';
import { reviewGroups } from '../deposition-ledger.js';

export const WHO={examiner:'Opposing counsel',defender:'Opposing counsel',witness:'Witness',reporter:'Court reporter',you:'You',note:'For the record'};

export function callFeedback(r){
  const expected=OBJECTIONS[r.key]?.label;
  if(r.resolution)return ['neutral',r.resolution==='withdraw'?'Rephrase the question':'Ruling recorded'];
  if(r.call==='ask')return r.objection?['error','✕ Objection drawn · '+expected]:['correct','✓ Clean question'];
  if(r.result==='correct')return ['correct','✓ Correct objection · '+expected];
  if(r.result==='missed')return ['error','✕ Missed objection · '+(r.call==='timeout'?'Time expired · ':'')+expected];
  if(r.result==='wrong')return ['error',expected?'✕ Wrong ground · '+OBJECTIONS[r.call].label+' → '+expected:'✕ Unnecessary objection · Let the witness answer'];
  return r.call==='timeout'?['neutral','Time expired · No objection needed']:['correct','✓ Correct · No objection needed'];
}

export function createDepositionScene({act,showDialogue,hideDialogue,say,clearScene,buildNpcs,sfx,openTranscript,onDisbarred,getState,now,sit,stand,music,getRules,setRules,getFile,setFile,entrance,departure,exhibits}){
  const table=options=>tableDialogue(showDialogue,options);
  const file=back=>reviewObjections(session()?.jurisdiction||getRules(),back);
  const session=()=>getState().deposition;
  const live=()=>!!session()&&!session().done;
  const choice=(label,fn)=>({label,fn});
  let clock=null,wait=null,busy=false,generation=0,askedAt=0,ready=false;
  let arming=false,queued=null;
  const log=()=>session()?.transcript||[];
  const controls=()=>({run:session()?.run,revision:session()?.revision});
  const box=()=>document.getElementById('dialogue');
  function clear(){
    clearTimeout(clock);clearTimeout(wait);clock=wait=null;
    clearScene();hideDialogueTimer();delete box().dataset.feedback;
  }
  function cancel(){
    generation++;leaving=false;busy=false;ready=false;arming=false;queued=null;clear();stand(false);music(false);
  }
  let leaving=false;
  async function walkOut(done){
    if(leaving)return;
    clear();ready=false;leaving=true;
    const token=++generation;
    try {
      if(session()?.done)await stage('leave');
      else await act({type:'deposition_quit',...controls()});
    } catch {
      if(token===generation){leaving=false;open();}
      return;
    }
    if(token!==generation)return;
    let ended=false;
    const exit=()=>{
      if(ended||token!==generation)return;
      ended=true;leaving=false;hideDialogue();stand();music(false);done();
    };
    table({name:'Off the record',text:'The parties are leaving the room.',choices:[choice('Skip exit',exit)]});
    departure(exit);
  }
  function confirmEnd(){
    table({name:'End deposition?',text:'End this session and keep the decisions already on the record?',
      choices:[choice('Return to break',breakMenu),choice('End deposition',()=>walkOut(buildNpcs))]});
  }
  function quit(){
    clear();generation++;ready=false;hideDialogue();stand();music(false);
    return act({type:'deposition_quit',...controls()}).finally(buildNpcs);
  }
  function readBack(back){
    clear();openTranscript(log(),back,{session:session(),exhibits:exhibitsIntroduced(session())});
  }
  function chooseFile(){
    table({name:'Choose a file',text:'Select a matter to see the witnesses and choose a side. Earn 100 gold per correct decision, including repeat practice.',
      choices:[...depositionFiles().map(f=>choice((getFile()===f.id?'★ ':'')+f.caption+' · '+f.defendWitness+' / '+f.takeWitness,()=>{
        setFile(f.id);setup('defend');
      })),choice('Cancel',hideDialogue)]});
  }
  function setup(mode){
    const f=depositionFile(getFile()),rules=depositionRules(getRules());
    const next=rules.id==='federal'?'california':'federal';
    const repeat=Object.entries(getState().depositionPaid).some(([k,v])=>v===dayKey(now())&&k.endsWith(':'+mode));
    const timing=mode==='defend'?'Defense · '+DEPOSITION_OBJECTION_MS/1000+' seconds per question. Use Pause timer or Esc for a break.':'Taking testimony · Untimed. Take as long as you need.';
    table({name:f.caption,text:timing+' '+f.summary+' '+rules.label+' · '+(repeat?'Practice · No Ethics loss.':'Wrong objections or flawed questions cost 1 Ethics.')+' Correct calls and clean questions earn 100 gold. Marking alone earns nothing.',
      choices:[choice((mode==='defend'?'✓ ':'')+'Defend '+f.defend.witness.name,()=>setup('defend')),
        choice((mode==='take'?'✓ ':'')+'Take testimony from '+f.take.witness.name,()=>setup('take')),
        choice('Switch to '+depositionRules(next).label,()=>{setRules(next);setup(mode);}),
        choice('Review file',()=>file(()=>setup(mode))),choice('Begin',()=>begin(mode)),choice('Choose another file',chooseFile),choice('Cancel',hideDialogue)]});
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
      const timed=mode==='defend';
      table({name:'S.T.E.N.O. · On the record',text:(timed?'Start when you’re ready. Pause timer saves your time. ':'')+openingEntries(session())[0].text,
        choices:[choice('First question · '+(timed?clockLabel(DEPOSITION_OBJECTION_MS):'Untimed'),prompt),choice('Take a break',pause)]});
      // Taking testimony can advance when counsel finishes. Starting early,
      // pausing or leaving clears the playback and its completion callback.
      say(lines,timed?undefined:prompt);
    };
    table({name:'Conference room',text:'The parties are taking their seats.',choices:[choice('Skip entrance',seated)]});
    entrance(seated);
  }
  async function stage(op){
    const token=generation;
    await act({type:'deposition_stage',op,...controls()});
    if(token!==generation)return false;
    return true;
  }
  async function pause(end=false){
    if(arming){queued??=()=>pause(end);return;}
    if(leaving||busy||session()?.paused)return;
    ready=false;clear();music(false);hideDialogue();
    if(!await stage('pause'))return;
    say(sceneFor([{who:'reporter',text:'Off the record.'}]));
    if(end===true)confirmEnd();else breakMenu();
  }
  function breakMenu(){
    table({name:session().mode==='defend'?'Timer paused · '+clockLabel(session().remaining)+' left':'S.T.E.N.O. · Off the record.',
      text:'Your place is saved. Resume when you’re ready. The firm clock continues online.',
      choices:[choice('Resume deposition',()=>prompt(true)),choice('Review file',()=>file(breakMenu)),choice('End deposition',confirmEnd)]});
  }
  function open(){
    if(session()?.awaitingExit)return table({name:'S.T.E.N.O.',text:'The last answer is on the record.',choices:[choice('Off the record',()=>walkOut(finish))]});
    if(!live())return chooseFile();
    buildNpcs();sit();
    if(session().paused)return breakMenu();
    return prompt();
  }
  function timer(s){
    const counter=box().querySelector('.table-clock');
    const tick=()=>{
      const left=s.deadline-now();
      if(left<=0){step({type:'deposition_answer',choice:'timeout'});return;}
      const label=clockLabel(left);
      if(counter.textContent!==label)counter.textContent=label;
      showDialogueTimer(left/DEPOSITION_OBJECTION_MS);clock=setTimeout(tick,Math.min(left,100));
    };
    tick();
  }
  // Paint the clickable question first. During the paint and the server round
  // trip accept one early answer or pause. A saved deadline is never restarted.
  async function startClock(resume,entries){
    const token=generation;
    arming=true;
    if(!session().deadline){
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if(token!==generation)return;
    }
    try{
      if(!await stage(resume?'resume':'ready'))return;
    }catch(error){
      if(token!==generation)return;
      arming=false;queued=null;hideDialogueTimer();
      table({name:'S.T.E.N.O.',text:error.message,choices:[choice('Return to the record',open)]});
      return;
    }
    arming=false;ready=true;askedAt=now();
    const early=queued;queued=null;
    if(early)return early();
    say(sceneFor(entries));
    timer(session());
  }
  async function prompt(resume=false){
    clear();
    if(!session())return;
    if(session().done)return finish();
    document.querySelector('.exhibit-reader[open]')?.close();
    sit();music(true);
    const s=session(),roles=depositionRoles(s),q=currentQuestion(s),f=depositionFile(s.id);
    const tools=[s.mode==='defend'?{label:'Pause timer',fn:pause,pauseTimer:true}:choice('Take a break',pause),
      choice('End deposition',()=>pause(true))];
    const back=resume?[{who:'reporter',text:'Back on the record.'}]:[];
    if(s.mode==='defend'){
      const entries=questionEntries(s);
      const left=s.deadline?Math.max(0,s.deadline-now()):s.remaining;
      table({name:roles.counsel.name+' · Q'+(s.turn+1)+' of '+f.defend.turns.length+' · '+depositionRules(s.jurisdiction).short,
        text:entries.filter(e=>e.who==='examiner').map(e=>e.text).join(' '),tools, countdown:clockLabel(left), numbered:true,choices:[...objectionKeys(s).map(k=>choice(callLabel(k),()=>step({type:'deposition_answer',choice:k}))),
          choice('No objection',()=>step({type:'deposition_answer',choice:'none'}))]});
      showDialogueTimer(left/DEPOSITION_OBJECTION_MS);
      return startClock(resume,resume?back:entries);
    }
    if(!await stage(resume?'resume':'ready'))return;
    ready=true;askedAt=now();
    if(resume)say(sceneFor(back));
    if(s.pending){
      const flaw=s.pending.flaw;
      table({name:roles.counsel.name+' · '+OBJECTIONS[flaw].short,text:OBJECTIONS[flaw].note,
        choices:[choice('Withdraw and rephrase',()=>step({type:'deposition_resolve',how:'withdraw'})),
          choice(flaw==='privilege'?'Insist on an answer':'Proceed with the question',()=>step({type:'deposition_resolve',how:'proceed'}))],tools});
    }else table({name:'Topic '+(s.turn+1)+' · '+q.topic,text:'Choose a question for '+roles.witness.name+'.',
      choices:[...q.options.map(o=>choice(o.text,()=>step({type:'deposition_ask',option:o.index})))],tools,numbered:true});
  }
  async function step(action){
    if(arming){queued??=()=>step(action);return;}
    if(busy||!ready||!live())return;
    ready=false;busy=true;clear();
    const token=generation,s=session(),skip=s.mode==='defend'?questionEntries(s).length:0;
    const question=currentQuestion(s);
    table({name:'S.T.E.N.O.',text:'Recording your call…',choices:[choice('Recording…',()=>{})]});
    try{
      const {result:r}=await act({...action,...controls(),ms:now()-askedAt});
      if(token!==generation)return;
      if(r.disbarred){cancel();onDisbarred(r);return;}
      const [tone,title]=callFeedback(r);
      function feedback(){
        table({name:title,text:'',review:callReview(r,question,s,action.option),
          choices:[choice(r.done?'Off the record':r.pending?'Answer the objection':'Next question',()=>r.done?walkOut(finish):prompt())],
          tools:[...(r.done?[]:[choice('Take a break',pause)]),choice('Exhibits',exhibits),
            choice('Read the transcript',()=>{hideDialogue();readBack(feedback);})]});
        box().dataset.feedback=tone;
      }
      feedback();
      if(r.earned)sfx('coin');else if(tone==='error')sfx('gavel');
      wait=setTimeout(()=>say(sceneFor(r.entries,{skip})),180);
    }catch(e){
      if(token===generation)table({name:'S.T.E.N.O.',text:e.message,choices:[choice('Return to the record',open)]});
    }finally{busy=false;}
  }
  function finish(){
    const s=session();music(false);buildNpcs();
    const summary=summaryText(s,depositionSummary(s),s.totals);
    const groups=reviewGroups({entries:getState().depositionLedger.filter(e=>e.run===s.run)});
    table({name:'Off the record',text:summary+' Objections to review · '+(groups.map(g=>g.title+' × '+g.items.length).join(', ')||'None'),
      choices:[choice('Review objections and transcript',()=>readBack(finish)),choice('Close the file',quit)]});
  }
  return {open,review:()=>file(),resume:prompt,pause,cancel,quit,transcript:()=>readBack(()=>{}),active:live,timed:()=>arming||clock!==null,get log(){return log();},WHO};
}
