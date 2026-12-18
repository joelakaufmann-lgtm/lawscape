import { summon } from './jury-pool.js';
import { districtSteps, judges } from './district-trial.js';
import { hearing, evidence } from './appeal.js';

export const COURT_VERSION=2;
export const mockPlaces={district_court:'Mars v. Moneybags',courtroom:'Vega v. Movemo, LLC'};
export const courtRoles={district_court:['da','defense'],courtroom:['rider','movemo']};
export const roleLabels={da:'Prosecution',defense:'Defense',rider:'Vega',movemo:'Movemo',watch:'Gallery'};
export const trialExhibits={
  rule:['Gate Rule 4','Knowingly moving restricted goods past inspection without a permit is prohibited. Customs found restricted spores under the blue cloth. No permit was issued.'],
  A:['A · Signed receipt','Moneybags signed for blue cloth ordered by Widget. The receipt lists no parcel.'],
  B:['B · Gate 4 still','A hooded person pushes a cart of blue cloth past the checkpoint. The face is obscured.'],
};
export function exhibits(zone){return zone==='courtroom'?evidence:trialExhibits;}
const additions={
  appear:{turn:'rider',stage:'Call of the case',who:'derek_balam',line:'Vega v. Movemo, LLC. Counsel, enter your appearances.',prompt:'Rosa Vega challenges the tribunal’s reading of Rule 12. Choose how to use your 90 seconds.',
    options:[['reserve','For Vega. I reserve 20 seconds.','appearM'],['all','For Vega. I will use all my time in chief.','appearM']]},
  appearM:{turn:'movemo',stage:'Appearances',who:'linda',line:'Linda Firestone for Movemo, LLC. Please introduce yourself as my co-counsel.',prompt:'The record is closed. The rider opens first.',
    options:[['ready','For Movemo, ready for argument.','rule']]},
  rule:{turn:'rider',stage:'Opening · Uninterrupted',who:'derek_balam',line:'The first 15 seconds are yours. Choose your rule when ready.',prompt:'Lead with your theory of what it means to enter a stop.',
    options:[['motion','Rule 12 requires a physical response to the command.','open','You identified a physical threshold.'],['result','Rule 12 guarantees there will be no crash.','open','The rule speaks of entering a stop. Where is a guarantee in the text?']]},
  finalR:{turn:'rider',stage:'Final questions · Seat 6',who:'scj-110',line:'What do you concede about the limits of this video?',prompt:'Answer the question, then state the relief you seek.',
    options:[['admit','We cannot see wheel speed. Vacate and remand for a finding on actual braking.','ruleM','A useful concession and a specific remedy.'],['no','Nothing is missing. Award damages now.','ruleM','Exhibit A has a blind spot. The tribunal still has fact finding to do.']]},
  ruleM:{turn:'movemo',stage:'Response · Uninterrupted',who:'linda',line:'Co-counsel, the first 15 seconds are yours. Give us a workable standard.',prompt:'Argue the narrowest reading that supports affirmance.',
    options:[['start','A verified start of the safety sequence suffices.','response','Explain how to verify entry.'],['risk','The rider accepted the risks of a robot taxi.','response','This introduces a fact outside the stipulated record.']]},
  finalM:{turn:'movemo',stage:'Final questions · Seat 8',who:'scj-114',line:'What is the narrowest ground to affirm?',prompt:'State what Exhibit B does and does not prove.',
    options:[['affirm','Affirm if sending a verified command begins the sequence. The log alone cannot prove wheel speed.','reply','You linked the requested disposition to your reading of the rule.'],['deny','Affirm because a passenger can never recover.','reply','That categorical rule goes beyond the question presented.']]},
  reply:{turn:'rider',stage:'Rebuttal',who:'derek_balam',line:'Counsel for Vega, address the other side’s argument.',prompt:'Use your reserve to answer the command theory.',
    options:[['rejoin','A sent command can fail in transit. The cab must begin to respond.','rebut','You answered the other side’s proposed threshold.'],['repeat','The collision proves everything.','rebut','Address what the log can establish.']]},
};
const trialTurn={call:'da',direct:'da',leading:'da',ruling:'da',seen:'defense',story:'defense',limit:'defense',defendant:'da',attack:'da',receipt:'defense',signature:'defense'};
// The ordinary room only needs to know who is standing and who is in the box.
// The transcript and testimony are for players who join the hearing.
export function districtFloor({at,rev,judge,step,panel}){
  const witness=['direct','leading','ruling','seen','story','limit'].includes(step)?'tailor':
    ['defendant','attack','receipt'].includes(step)?'moneybags':null;
  return {zone:'district_court',at,rev,judge,turn:trialTurn[step]||null,witness,seats:panel?.seats};
}
export function mockTurn(s){
  if(s.zone==='district_court'){
    const [who,line,,prompt,choices,stage]=districtSteps(s.judge)[s.step];
    return {who,line,prompt,stage,turn:trialTurn[s.step],options:trialTurn[s.step]?choices.map(([to,label])=>[to,label,to]):[]};
  }
  const node=additions[s.step]||hearing[s.step];
  const redirects={seal:'appear',boundary:'finalR',hard:'finalM',finalM:s.reserve?'reply':'end'};
  return {...node,...(node.who.startsWith('scj-')?{who:'bench',justiceId:node.who}:{}),
    options:node.options.map(([id,text,to,reason])=>[id,text,redirects[s.step]||to,reason])};
}
export function newPractice(zone,judge,now){
  if(!Object.hasOwn(mockPlaces,zone)||(zone==='district_court'&&!Object.hasOwn(judges,judge)))throw Error('Choose a case and judge.');
  return {zone,...(zone==='district_court'?{panel:summon()}:{}),judge:zone==='district_court'?judge:null,version:COURT_VERSION,
    step:zone==='district_court'?'call':'witness',history:[],rev:0,at:now,deadline:0,reserve:0,sealed:false};
}
export function decide(s,side,rev,id,now){
  const node=mockTurn(s);
  if(s.panel?.adjourned||!node.turn||side!==node.turn||rev!==s.rev||s.version!==COURT_VERSION||s.history.length>=60)return null;
  const answer=node.options.find(move=>move[0]===id);
  if(!answer)return null;
  const history=[...s.history,{step:s.step,id}];
  const reserve=id==='reserve'?20:s.reserve;
  let step=answer[2],deadline=s.deadline;
  // At the red light accept the pending answer once. No new question starts.
  if(deadline&&now>=deadline)step=['rebut','reply'].includes(s.step)?'end':node.turn==='rider'?'ruleM':reserve?'reply':'end';
  if(step==='rule')deadline=now+1000*(90-reserve);
  if(step==='ruleM')deadline=now+90000;
  if(step==='reply')deadline=now+reserve*1000;
  if(step==='end')deadline=0;
  return {...s,step,reserve,deadline,history,rev:s.rev+1,at:now,sealed:s.sealed||s.step==='seal'};
}
export function minutesOfCase(s){
  return s.history.map(({step,id})=>{
    const n=mockTurn({...s,step}), choice=n.options.find(m=>m[0]===id);
    return {turn:n.turn,stage:n.stage,line:n.line,answer:choice[1],note:choice[3]};
  });
}
// A typed suggestion is strictly local. An explicit click always commits the move.
export function suggestMove(input,options){
  const tokens=s=>new Set(s.toLowerCase().match(/[a-z]{4,}/g)||[]);
  const words=tokens(input);
  const scores=options.map(([id,label])=>({id,count:[...tokens(label)].filter(w=>words.has(w)).length})).sort((a,b)=>b.count-a.count);
  return scores[0]?.count>=3&&scores[0].count>(scores[1]?.count||0)+1?scores[0].id:null;
}
