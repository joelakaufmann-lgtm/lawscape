import { showDialogue } from './dialogue.js';
import { state } from '../state.js';
import { CAREERS } from '../data/careers.js';
import { PRESS_ORDER, PRESS_COST, QUOTES, pressOptions } from '../dome-life.js';

const amendedOrder='Mars District Court • Amended Order 7. Until the hearing, only the court clerk may confirm the schedule. Counsel must not discuss the schedule, interviews, evidence or guilt with the press.';
const terms=['Ship the mugs by carrier from Earth.','Deliver the mugs to the Mars receiving dock.'];
const questions=['What does the log show?','What did you see?','What remains uncertain?'];
const answers={
  client:['I signed for three containers at 16:40. The next page is missing.','I broke the seal because I heard a rattle. I never took the sample. Please keep this private.','I left the crate with the shift lead. I don’t know who signed it back in.'],
  witness:['The scanner lost power before the return entry.','I saw the courier move a crate. I could not see inside.','I can’t say whether the sample was ever packed.'],
};
const files={
  defense:'Your client, a courier, is accused of taking a mineral sample. The public log ends at 16:40. Ask the client about the broken seal in private.',
  prosecution:'The complaint alleges theft of a mineral sample. The public log ends at 16:40. The loading assistant is available as a witness. The charge is an allegation.',
};
const subjects=role=>role==='defense'?['client','witness']:['witness'];

export function createClinic({page,card,button,link,add,act,go,close,end,seat,stand,onDispose,onAir}){
  function clause(){
    const box=page('Widget · In-house legal','CONTRACT 14  /  MARKUP','From Earth to Mars','The buyer wants a different delivery promise. Does moving a single verb shift the transit risk?');
    add(box,'del',terms[0]);add(box,'ins',terms[1]);
    button(box,'Discuss with Professor Jev',()=>go('law_school'));
  }
  function lesson(term=0,step=0){
    const box=page('Law School · Professor Jev','MODEL UCC  /  UNGRADED','The missing mugs','Mothership Cafe buys 120 mugs from Widget. The conforming goods disappear in transit from Earth. Assume no breach, insurance dispute or separate agreement about risk.');
    const docs=add(box,'div',null,'dome-grid');
    const sale=card(docs,'Sales agreement');
    add(sale,step?'mark':'p',terms[term]);add(sale,'p','Invoice payable in 30 days.');
    const slip=card(docs,'Carrier receipt','120 mugs received on Earth. No arrival scan on Mars.');
    const checks=['Reasonable carrier and transport arrangements confirmed.','All documents required for possession were provided.','The buyer received prompt notice of shipment.'];
    checks.slice(0,step-1).forEach(text=>{if(step>1)add(slip,'p','✓ '+text);});
    const hint=add(box,'p',null,'clinic-hint');hint.setAttribute('role','status');
    const retry=text=>{hint.textContent='Jev · '+text;};
    if(!step){
      add(box,'h4','What did Widget promise to do?');
      for(const [i,t] of terms.entries())button(box,t,()=>i===term?lesson(term,1):retry('Read the delivery verb in the signed agreement. Does it require arrival?'));
    }else if(step<=3){
      add(box,'h4',['','What would you check before relying on that receipt?','What must the buyer have to take possession?','What else should the seller communicate?'][step]);
      button(box,['','Check the carrier and transport contract','Check the required documents','Check prompt notice to the buyer'][step],()=>lesson(term,step+1));
      button(box,['','Check the color of the mugs','Check the buyer’s new menu','Check the date of the café opening'][step],()=>retry(['','What arrangements got the goods onto the ship?','Think about the paperwork required for release.','How will the buyer know the mugs have shipped?'][step]));
    }else{
      add(box,'h4','The mugs never reached Mars. Who bears the transit loss?');
      for(const [i,name] of ['Mothership Cafe · Buyer','Widget · Seller'].entries())
        button(box,name,()=>i===term?debrief(term):retry(term?'Was there proper tender at the required dock?':'Was there proper handoff to the carrier under this shipment term?'));
    }
    link(box,'UCC § 2-504 · Shipment by seller ↗','https://www.law.cornell.edu/ucc/2/2-504');
  }
  function debrief(term){
    const box=page('Professor Jev · Debrief','THE MISSING MUGS  /  UNGRADED',term?'Widget bears the loss':'Mothership bears the loss','The same receipt can lead to different results. The delivery clause tells us where to look.');
    card(box,terms[0],'Shipment contract · Proper handoff to the carrier shifted transit risk to the buyer.');
    card(box,terms[1],'Destination contract · Widget still bore the risk. The goods never reached the dock for proper tender to the buyer there.');
    link(box,'UCC § 2-509(1), (4) · Risk of loss ↗','https://www.law.cornell.edu/ucc/2/2-509');
    button(box,'Change just the delivery term',()=>lesson(1-term),'primary');
    button(box,'Visit the Law Library',()=>go('law_library'));
  }
  function notes(box,role){
    if(!role)return;
    for(const subject of subjects(role)){
      const mask=state.mineral.interviews[role+'-'+subject]||0;
      questions.forEach((question,i)=>{
        if(mask&(1<<i))card(box,subject+' · Private · '+question,answers[subject][i]);
      });
    }
  }
  function tribute(){
    const defense=state.zone==='defender', name=defense?'John Adams':'Preet Bharara';
    close();
    const file={label:'Open Lithy-Um',fn:intake};
    showDialogue({name,text:defense?'I defended the Martian soldiers after the Ares Square Massacre.':'We’re investigating Mr. Moneybags over a disputed shipping record.',
      choices:[{label:defense?'Why defend an unpopular client?':'What does the lost record prove?',fn:()=>showDialogue({
        name,text:defense?'The crowd had already decided what happened. My job was to ask what each witness actually saw and what each soldier actually did.':
          'A gap at 16:40 is a question. Before I make an accusation, I want the scanner log and Goldie Sachs’s account of the outage.',
        choices:[file,{label:'Goodbye'}]})},file,{label:'Goodbye'}]});
  }
  function intake(){
    const role=state.zone==='defender'?'defense':'prosecution';
    const box=page('The missing mineral sample',role.toUpperCase()+'  /  FICTIONAL MARS FILE','Lithy-Um',files[role]);
    button(box,role==='defense'?'Ask John Adams about Ares Square':'Preet Bharara’s file · Mars v. Moneybags',tribute);
    card(box,'Public notice','Hearing Thursday at 9 AM. Both sides may confirm the schedule. All interviews stay private.');
    notes(box,role);
    button(box,'Take '+role+' file and visit jail',async()=>{
      await act({type:'take_file'});go('jail');
    },'primary');
    button(box,'Take file and stay here',async()=>{await act({type:'take_file'});close();});
  }
  function choose(box){
    add(box,'p','Take a file at either office. Each side keeps separate interviews. Your press career stays the same.');
    button(box,'Public Defenders Office of Mars',()=>go('defenders_lobby'));
    button(box,'District Attorneys Office of Mars',()=>go('attorneys_lobby'));
  }
  function interview(subject,place=8){
    const {role}=state.mineral;
    const box=page('Jail · Visiting room','PRIVATE INTERVIEW  /  '+(role||'NO FILE').toUpperCase(),'The missing mineral sample',files[role]);
    if(!role)return choose(box);
    if(place===4 && role!=='defense'){
      card(box,'Private client table','Lithy-Um meets with defense counsel here. The loading assistant is available at the other table.');
      button(box,'Stand up',close);return;
    }
    seat(place);onDispose(stand);
    if(!subject){
      for(const person of subjects(role))button(box,'Speak to the '+person,()=>interview(person,person==='client'?4:8));
    }else{
      add(box,'h4',subject==='client'?'Defense client · Lithy-Um':'Witness · Loading assistant');
      questions.forEach((q,question)=>button(box,q,async()=>{
        await act({type:'interview',subject,question});interview(subject,place);
      }));
      if(role==='defense')button(box,'Choose another interview',()=>interview());
    }
    notes(box,role);
    button(box,'Stand up',close);
    button(box,'Stand and visit District Court',()=>go('district_court'));
    button(box,'Stand and visit the Supreme Court',()=>go('courtroom'));
  }
  function liveCamera(){
    if(state.zone==='newsroom'){onAir(true);onDispose(()=>onAir(false));}
  }
  function statement(role,key){
    const career=CAREERS[role];
    if(key==='privileged')return ['You shared privileged information.',career.headline,career.lesson];
    if(key==='decline')return ['“No comment, thank you.”',career.name+' declines comment','You kept the communication private.'];
    // Previously saved Order 7 decisions remain readable.
    return Object.hasOwn(QUOTES,key)?QUOTES[key]:null;
  }
  function careers(){
    const box=page('MBC · Career paths','PRIVATE  /  CHOOSE A PATH','Who are you speaking for?',
      'Your choice changes the office route in Travel and the press interview. Your case files, BarMail and progress stay with you.');
    for(const [id,path] of Object.entries(CAREERS)){
      const row=card(box,path.name,path.assignment+'.');
      const saved=statement(id,state.mineral.statements[id]);
      if(saved)add(row,'p','Saved headline · '+saved[1]);
      button(row,(id===state.career?'Current path':'Switch to '+path.name)+' · '+path.story,async()=>{
        if(id!==state.career)await act({type:'choose_career',career:id});
        if(state.zone==='law_library')headlines();else press();
      },id===state.career?'primary':'');
    }
  }
  function press(practice=false){
    const role=state.career, path=CAREERS[role];
    if(!practice&&state.mineral.statements[role])return headlines();
    const box=page('MBC · '+path.name,practice?'PRIVATE REPLAY':'FICTIONAL INTERVIEW  /  PRIVATE',path.question,
      practice?'This replay leaves your Ethics and saved headline unchanged.':'Your decision stays out of chat. One headline per career.');
    if(!practice)liveCamera();
    card(box,path.story,path.secret+' In this exercise the communication is privileged and disclosure is forbidden.');
    button(box,'Decline to comment',()=>answer('decline'),'primary');
    button(box,'Tell them privileged information'+(practice?'':' · −'+Math.min(PRESS_COST,state.ethics)+' Ethics'),()=>{
      if(practice)return answer('privileged');
      const confirm=page('MBC · '+path.name,'PRIVILEGED INFORMATION', 'Put this on the record?',
        'You’ll lose '+Math.min(PRESS_COST,state.ethics)+' Ethics.'+(state.ethics<=PRESS_COST?' This ends your run.':''));
      liveCamera();
      button(confirm,'Go back',()=>press(),'primary');
      button(confirm,'Confirm disclosure',()=>answer('privileged'));
    });
    async function answer(key){
      if(practice)return outcome(role,key,null);
      const {result,ended}=await act({type:'press_statement',role,quote:key});
      if(ended){close();return end('You disclosed privileged information to the press. '+path.lesson);}
      if(result.repeat)return headlines();
      outcome(role,result.quote,result.loss);
    }
    button(box,'Change career path',careers);
    button(box,'Walk away',close);
  }
  function outcome(role,key,loss){
    const [quote,headline,reason]=statement(role,key);
    const box=page('MBC · Debrief',CAREERS[role].name+'  /  '+(loss===null?'PRIVATE REPLAY':loss?'−'+loss+' ETHICS':'NO LOSS'),headline,quote);
    card(box,'What changed?',reason);
    button(box,'Practice another answer',()=>press(true));
    button(box,'My headlines',headlines);
    button(box,'Study at the Law Library',()=>go('law_library'));
  }
  function headlines(){
    const role=state.career, path=CAREERS[role];
    const box=page('MBC · Your headlines','PRIVATE  /  '+path.name,path.story,'Your first decision on each path stays on file. Practice never costs Ethics.');
    const saved=statement(role,state.mineral.statements[role]);
    if(saved)card(box,saved[1],saved[0]+' '+saved[2]);
    else if(state.zone==='law_library')button(box,'Visit MBC',()=>go('newsroom'));
    else button(box,'Meet the reporter',()=>press());
    button(box,'Practice the interview',()=>press(true));
    button(box,'Change career path',careers);
    button(box,path.assignment,()=>go(path.office));
    if(files[role]){
      button(box,'Practice · Order 7',()=>orderDrill(role));
      notes(box,role);
    }
  }
  function orderDrill(role,amended=false){
    const box=page('MBC · The missing mineral sample',CAREERS[role].name+'  /  PRIVATE REPLAY','“Can you confirm the hearing time?”',amended?amendedOrder:PRESS_ORDER);
    card(box,'Instructions','Your side authorizes you to confirm the public schedule. This drill leaves your Ethics and headline unchanged.');
    button(box,amended?'Restore the original order':'Try an order restricting the schedule',()=>orderDrill(role,!amended));
    for(const key of pressOptions(role))button(box,QUOTES[key][0],()=>{
      const restricted=amended&&key==='schedule';
      const result=page('MBC · Order 7','PRIVATE REPLAY',restricted?'Only the clerk can confirm the time':QUOTES[key][1],
        restricted?'The amended order bars counsel from confirming the time despite your instructions.':QUOTES[key][2]);
      button(result,'Practice another answer',()=>orderDrill(role,amended));
      button(result,'My headlines',headlines);
    });
  }
  return {tribute,case_file:intake,clause,class:()=>lesson(),press:()=>press(),interview:()=>interview(),prisoner_interview:()=>interview('client',4),headlines};
}
