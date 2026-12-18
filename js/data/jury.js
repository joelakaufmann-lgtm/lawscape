import { jurors } from './jury-pool.js';
// This is a public teaching exercise after the case. Jurors weigh only the
// closed Mars record. A moderator can question them but cannot set their votes.
export const JURY_FOCUS = { still:'Gate 4 photo', receipt:'Signed receipt', witness:'Hem’s testimony', rule:'Knowledge' };
const seats = {
  still: ['Noor', 'What can you identify in the Gate 4 still?', 'I can make out the cart and the blue cloth. The hood hides the carrier’s face. I cannot identify Moneybags from this picture.'],
  receipt: ['Sol', 'What exactly did the signature acknowledge?', 'I started with the signature because it links Moneybags to the order. Then I read the item description. It says blue cloth. The parcel is missing.'],
  witness: ['Paz', 'How far does Hem’s view from the window take us?', 'Hem saw a red seal go under the cloth. On cross, Hem couldn’t identify a face. Seeing the parcel move is different from recognizing the carrier.'],
  rule: ['Ivo', 'What must we still establish under Gate Rule 4?', 'Customs found restricted spores and there was no permit. To find a knowing violation by Moneybags, I still need a link between him and the concealed goods.'],
};

export function juryIssues(state) {
  const heard = new Set(state.history.map(m => m.step));
  const corrections = {
    still: heard.has('leading') && 'The leading question was excluded. I can’t use counsel’s identification as testimony.',
    witness: heard.has('story') && 'The judge ruled out speculation about intent.',
    receipt: heard.has('attack') && 'The objection to the wealth question was sustained.',
    rule: heard.has('signature') && 'Counsel reconsidered the signature. That choice adds no evidence.',
  };
  return Object.entries(seats).map(([id, [name, prompt, response]]) => ({
    id, name, prompt, response: [corrections[id], response].filter(Boolean).join(' '),
    finding: 'Not proved',
  }));
}

// The Chief controls four issue prompts. The five follow-ups and every
// vote come from the case, never from a moderator or a player profile.
const followUps=[
  ['still','What can the photo tell us about the contents?', 'The cloth is visible. The photo cannot show whether the carrier saw the parcel underneath.',
    'The face is visible now. The cloth still covers the parcel.', 'The message cannot remove the hood from the photo.', 'The photo identifies the person who sent the acknowledgment.'],
  ['receipt','Did the buyer have to push the cart?', 'Someone can approve a purchase without making the delivery. Exhibit A has no driver field.',
    'The buyer pushed the cart, but the order says nothing about spores.', 'Knowing what is under the cloth does not prove delivery.', 'We now have proof of both delivery and knowledge beyond the order.'],
  ['witness','How does the red seal help?', 'The seal connects the parcel with the cloth. It does not identify the person who put it there.',
    'The driver is visible. Hem still cannot tell us what that person knew.', 'The message explains knowledge, but Hem saw no face.', 'Hem’s account fits the photograph and the earlier message.'],
  ['rule','Which part is undisputed?', 'Customs found restricted spores and no permit. That establishes an unlawful crossing. We still need proof about this defendant.',
    'An identified crossing alone is short of a knowing one.', 'The acknowledgment establishes knowledge but leaves the crossing unattributed.', 'The restricted cargo, missing permit and knowing crossing are all linked.'],
  ['rule','What does the defendant’s denial change?', 'I can question his denial without assuming the opposite is proved. I need independent evidence of identity and knowledge.',
    'The image challenges any denial of delivery, but not a denial of knowledge.', 'His message challenges his denial of knowledge. I still need the driver’s identity.', 'The independent evidence now answers both questions despite his denial.'],
];
export function jurySeats(state) {
  const base=juryIssues(state);
  if(!state.panel)return base; // Old local replay.
  const {seats:ids,seed,adjourned}=state.panel;
  if(adjourned||ids.length<9)return [];
  const scripts=[...base,...followUps.map(([id,prompt,response],i)=>({
    id,prompt,response,follow:i,finding:'Not proved',
  }))];
  return scripts.map((script,index)=>{
    const position=(index+seed)%9, num=ids[position];
    // A preliminary view on a single issue is distinct from a vote on
    // the full record. Each speaker weighs both links after discussion.
    const initial=script.id==='receipt'||script.id==='still'?'Undecided':'Not proved';
    return {...script,num,position,initial,name:jurors.get(num).name};
  });
}

export function juryTally(ballots) {
  if(ballots.length!==9)return 'Adjourned';
  return ballots.every(v=>v===ballots[0])?ballots[0]:'No agreement';
}

export function juryDiscussion(state, focus, chair) {
  if(state.zone!=='district_court'||state.step!=='gap'||!Object.hasOwn(seats,focus))return null;
  const panel=jurySeats(state);
  if(!panel.length)return null;
  const order=chair?.order??[focus,...Object.keys(seats).filter(id=>id!==focus)];
  const turns=order.flatMap(id=>panel.filter(s=>s.id===id).map(seat=>({
    ...seat,prompt:seat.follow===undefined?chair?.questions[id]??seat.prompt:seat.prompt,
  })));
  const ballots=turns.map(s=>s.finding);
  return {
    turns,count:ballots.filter(v=>v==='Not proved').length,
    finding:state.panel?juryTally(ballots):'Not proved',
    foreperson:state.panel?jurors.get(state.panel.seats[state.panel.seed%9]).name:null,
    closing:chair?.closing??'Which piece of evidence would change your assessment of who moved the parcel and what they knew?',
  };
}

// A separate exercise, never part of the closed record or the chair's prompt.
const hypotheticalReasons = {
  photo: {
    still: 'I recognize Moneybags at the gate. The cloth still hides the spores.',
    receipt: 'I can link the buyer to the cart, but he signed only for cloth.',
    witness: 'The photo fills the gap in Hem’s view. Did Moneybags see the parcel go in?',
    rule: 'I can identify the carrier. I still need proof he knew about the spores.',
  },
  acknowledgment: {
    still: 'He knew about this cart, but the hood still hides the carrier’s face.',
    receipt: 'This goes beyond the cloth receipt. Knowing the contents doesn’t put him at the gate.',
    witness: 'I believe he knew. Hem still couldn’t identify who pushed the cart.',
    rule: 'Knowledge is established. Someone else could have made the crossing.',
  },
  both: {
    still: 'I see him pushing the very cart he knew held spores.',
    receipt: 'His earlier acknowledgment covers the spores, and the photo places him at the gate.',
    witness: 'Hem saw the parcel go in. Now I know who took it through and what he knew.',
    rule: 'He knowingly moved restricted spores past inspection without a permit.',
  },
};

export function juryWhatIf(turns, {photo, acknowledgment}) {
  const both = photo && acknowledgment;
  const reasons = both ? hypotheticalReasons.both : photo ? hypotheticalReasons.photo :
    acknowledgment ? hypotheticalReasons.acknowledgment : null;
  return turns.map(({id, name, response, finding, follow}) => ({
    id, name, response: reasons && follow!==undefined ? followUps[follow][both?5:photo?3:4] : reasons?.[id] ?? response, finding: both ? 'Proved' : finding,
  }));
}
