import { state } from '../state.js';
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
    button(box,'Discuss with Professor Claus',()=>go('law_school'));
  }
  function lesson(term=0,step=0){
    const box=page('Law School · Professor Claus','MODEL UCC  /  UNGRADED','The missing mugs','Mothership Cafe buys 120 mugs from Widget. The conforming goods disappear in transit from Earth. Assume no breach, insurance dispute or separate agreement about risk.');
    const docs=add(box,'div',null,'dome-grid');
    const sale=card(docs,'Sales agreement');
    add(sale,step?'mark':'p',terms[term]);add(sale,'p','Invoice payable in 30 days.');
    const slip=card(docs,'Carrier receipt','120 mugs received on Earth. No arrival scan on Mars.');
    const checks=['Reasonable carrier and transport arrangements confirmed.','All documents required for possession were provided.','The buyer received prompt notice of shipment.'];
    checks.slice(0,step-1).forEach(text=>{if(step>1)add(slip,'p','✓ '+text);});
    const hint=add(box,'p',null,'clinic-hint');hint.setAttribute('role','status');
    const retry=text=>{hint.textContent='Claus · '+text;};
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
    const box=page('Professor Claus · Debrief','THE MISSING MUGS  /  UNGRADED',term?'Widget bears the loss':'Mothership bears the loss','The same receipt can lead to different results. The delivery clause tells us where to look.');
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
    const defense=state.zone==='defender';
    const box=page(defense?'Public Defender · John Adams':'District Attorney · Preet Bharara','FROM THE OFFICE  /  FICTIONAL MARS ARCHIVE',
      defense?'The Ares Square Massacre':'Mars v. Moneybags',defense?
      'John Adams defended the Martian soldiers after the Ares Square Massacre. This Mars story honors his defense of British soldiers after the Boston Massacre.':
      'A tribute to former SDNY federal prosecutor Preet Bharara. In this fictional case, Mars is investigating Widget CEO Mr. Moneybags over a disputed shipping record.');
    const portrait=add(box,'div',null,'counsel-portrait');
    portrait.setAttribute('role','img');
    portrait.setAttribute('aria-label',defense?'John Adams as a brass automaton in colonial dress':'Preet Bharara holding a case file');
    if(defense)portrait.style.backgroundPositionX='77%';
    box.querySelector('h3').before(portrait);
    button(box,defense?'Why defend an unpopular client?':'What does the lost record prove?',()=>{
      card(box,defense?'John Adams':'Preet Bharara',defense?
        '“The crowd had already decided what happened. My job was to ask what each witness actually saw and what each soldier actually did.”':
        '“A gap at 16:40 is a question. Before I make an accusation, I want the scanner log and Larry Smellison’s account of the outage.”');
    });
    button(box,'Open Courier 17',intake);
  }
  function intake(){
    const role=state.zone==='defender'?'defense':'prosecution';
    const box=page('The missing mineral sample',role.toUpperCase()+'  /  FICTIONAL MARS FILE','Courier 17',files[role]);
    button(box,role==='defense'?'Ask John Adams about Ares Square':'Preet Bharara’s file · Mars v. Moneybags',tribute);
    card(box,'Public notice','Hearing Thursday at 9 AM. Both sides may confirm the schedule. All interviews stay private.');
    notes(box,role);
    button(box,'Take '+role+' file and visit jail',async()=>{
      await act({type:'take_file'});go('jail');
    },'primary');
    button(box,'Take file and stay here',async()=>{await act({type:'take_file'});close();});
  }
  function choose(box){
    add(box,'p','Take a file at one of the two offices. Each role keeps separate interviews and a separate press decision.');
    button(box,'Public Defenders Office of Mars',()=>go('defenders_lobby'));
    button(box,'District Attorneys Office of Mars',()=>go('attorneys_lobby'));
  }
  function interview(subject,place=8){
    const {role}=state.mineral;
    const box=page('Jail · Visiting room','PRIVATE INTERVIEW  /  '+(role||'NO FILE').toUpperCase(),'The missing mineral sample',files[role]);
    if(!role)return choose(box);
    if(place===4 && role!=='defense'){
      card(box,'Private client table','Courier 17 meets with defense counsel here. The loading assistant is available at the other table.');
      button(box,'Stand up',close);return;
    }
    seat(place);onDispose(stand);
    if(!subject){
      for(const person of subjects(role))button(box,'Speak to the '+person,()=>interview(person,person==='client'?4:8));
    }else{
      add(box,'h4',subject==='client'?'Defense client · Courier 17':'Witness · Loading assistant');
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
  function press(practice=false,amended=false){
    const {role,statements}=state.mineral;
    if(role&&statements[role]&&!practice)return headlines();
    const box=page('MBC · Live desk',(role||'PRESS')+'  /  '+(practice?'PRIVATE REPLAY':'FICTIONAL MARS FILE'),'“Did the courier tell you where the sample went?”',amended?amendedOrder:PRESS_ORDER);
    if(!role)return choose(box);
    if(!practice&&state.zone==='newsroom'){onAir(true);onDispose(()=>onAir(false));}
    card(box,'Instructions','You have express authority to confirm only the public schedule. '+(practice?'This replay cannot change your Ethics or your headline.':'Serious violations cost '+PRESS_COST+' Ethics once per role. Walking away is safe.'));
    if(practice)button(box,amended?'Restore the original order':'Try an order restricting the schedule',()=>press(true,!amended));
    notes(box,role);
    for(const key of pressOptions(role))button(box,QUOTES[key][0],()=>confirm(role,key,practice,amended));
    button(box,'Leave without speaking',close);
  }
  function confirm(role,key,practice,amended){
    const box=page('MBC',role+'  /  '+(practice?'PRACTICE ONLY':'CHECK YOUR QUOTE'),'Put this on the record?',amended?amendedOrder:PRESS_ORDER);
    if(!practice&&state.zone==='newsroom'){onAir(true);onDispose(()=>onAir(false));}
    add(box,'blockquote',QUOTES[key][0]);
    const severe=['admission','guilt','witness'].includes(key);
    if(!practice&&severe)add(box,'p','This violates Order 7. You will lose up to '+PRESS_COST+' Ethics.'+(state.ethics<=PRESS_COST?' This will end your run.':''));
    button(box,practice?'Check my answer':'Confirm statement',async()=>{
      if(practice)return outcome(role,key,null,amended);
      const {result,ended}=await act({type:'press_statement',role,quote:key});
      if(ended){close();return end('Your statement violated Order 7. '+QUOTES[result.quote][2]);}
      outcome(role,result.quote,result.loss);
    },'primary');
    button(box,'Revise',()=>press(practice,amended));button(box,'Walk away',close);
  }
  function outcome(role,key,loss,amended=false){
    const [quote,headline,reason]=QUOTES[key];
    const restricted=amended&&key==='schedule';
    const box=page('MBC · Debrief',role+'  /  '+(loss===null?'PRIVATE REPLAY':loss?'−'+loss+' ETHICS':'NO LOSS'),restricted?'Only the clerk can confirm the time':headline,quote);
    card(box,amended?'Amended Order 7':'Order 7',restricted?'The hearing is public and you have permission from your side. The amended order still bars counsel from confirming the schedule. Decline to comment.':reason);
    card(box,'Before speaking','Check what the client authorized, whether the statement could prejudice the hearing and what the order permits. A public schedule can still be restricted by a different order. You may always decline here.');
    button(box,'Practice another answer',()=>press(true,amended));
    button(box,'Study at the Law Library',()=>go('law_library'));
  }
  function headlines(){
    const {role,statements}=state.mineral;
    const box=page('MBC · Your headlines','YOUR STORIES  /  PRIVATE','The missing mineral sample',PRESS_ORDER);
    if(!role)return choose(box);
    const key=statements[role];
    if(key){
      card(box,QUOTES[key][1],QUOTES[key][0]);
      button(box,'Read debrief',()=>outcome(role,key,null));
      button(box,'Practice the interview',()=>press(true));
    }else if(state.zone==='newsroom')button(box,'Meet the reporter',()=>press());
    else button(box,'Visit the studio',()=>go('newsroom'));
    notes(box,role);
  }
  return {tribute,case_file:intake,clause,class:()=>lesson(),press:()=>press(),interview:()=>interview(),prisoner_interview:()=>interview('client',4),headlines};
}
