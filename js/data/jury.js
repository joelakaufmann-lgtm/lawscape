// This is a public teaching exercise after the case. Jurors weigh only the
// closed Mars record. A moderator can question them but cannot set their votes.
export const JURY_FOCUS = { still:'Gate 4 photo', receipt:'Signed receipt', witness:'Hem’s testimony', rule:'Knowledge' };
const seats = {
  still: ['Noor', 'What can you identify in the Gate 4 still?', 'I can make out the cart and the blue cloth. The hood hides the carrier’s face. I cannot identify Moneybags from this picture.'],
  receipt: ['Sol', 'What exactly did the signature acknowledge?', 'I started with the signature because it links Moneybags to the order. Then I read the item description. It says blue cloth. The parcel is missing.'],
  witness: ['Paz', 'How far does Hem’s view from the window take us?', 'Hem saw a red seal go under the cloth. On cross, Hem couldn’t identify a face. Seeing the parcel move is different from recognizing the carrier.'],
  rule: ['Ivo', 'What must we still establish under Gate Rule 4?', 'Customs found restricted spores and there was no permit. To find a knowing violation by Moneybags, I still need a link between him and the concealed goods.'],
};

export function jurySeats(state) {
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

export function juryDiscussion(state, focus, chair) {
  if (state.zone !== 'district_court' || state.step !== 'gap' || !Object.hasOwn(seats, focus)) return null;
  const panel = jurySeats(state);
  const order = chair?.order ?? [focus, ...panel.map(s => s.id).filter(id => id !== focus)];
  const turns = order.map(id => {
    const seat = panel.find(s => s.id === id);
    return { ...seat, prompt: chair?.questions[id] ?? seat.prompt };
  });
  return {
    turns, count: turns.filter(s => s.finding === 'Not proved').length,
    closing: chair?.closing ?? 'Which piece of evidence would change your assessment of who moved the parcel and what they knew?',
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
  return turns.map(({id, name, response, finding}) => ({
    id, name, response: reasons?.[id] ?? response, finding: both ? 'Proved' : finding,
  }));
}
