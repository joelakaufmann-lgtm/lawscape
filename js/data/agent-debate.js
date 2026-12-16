// An original, fictional Mars problem. Only turn numbers and ballots go over
// the socket. A room member cannot supply dialogue or change the speakers.
const opening = [
  ['scj-101', 'The grower told her AI agent, “Get the water back on today.” The supplier wants her to drop a claim for a lost crop. The offer expires in four minutes.'],
  ['scj-103', 'Stevens, read me the verb again. Get the water back on. Where did the grower say, “Give up my claim for the lost crop”?'],
  ['scj-108', 'She didn’t. But suppose the agent can send a counteroffer in ten seconds. The lawyer is in a tunnel. Do we let the next crop die too?'],
  ['scj-107', 'Stephen, whose crop? The manager has a radio. The families sharing that water line don’t. Did the agent even see their names?'],
  ['scj-104', 'And once the deal is sent, how does a family say no? I’d want a way to stop the agent before it speaks for anyone.'],
  ['scj-108', 'Then try this. The grower approves one sentence in advance. Restore water today, reserve every claim. Can the machine send that?'],
];

export const mandates = [
  { label: 'Draft only', detail: 'A human sends every message.' },
  { label: 'Send exact terms', detail: 'Send the approved sentence once.' },
  { label: 'Negotiate', detail: 'Trade up to 500 gold for water. No waivers.' },
];

const replies = [
  [
    ['scj-108', 'The draft sits in the outbox. Two minutes left. Scalia, if a second lawyer can sign on the surface, why didn’t we page her?'],
    ['scj-103', 'Page her. You’ve identified the real omission. Nobody gave a person who could act the job of answering the alarm.'],
  ],
  [
    ['scj-103', 'Send those words, once, to the water company. Now the company replies, “Agreed, subject to our usual release.” What happens?'],
    ['scj-101', 'Stop there. The grower approved a sentence. She never approved the release tucked behind that word “usual.”'],
  ],
  [
    ['scj-108', 'Good. The agent offers 300 gold. Back comes a price of 400, plus a lien on next season’s crop. Still below the cap, yes?'],
    ['scj-104', 'Below the cap, and suddenly the grower’s future is collateral. I’d stop at the first new term and put that choice to the grower.'],
  ],
  [
    ['scj-101', 'We’re split. Can we agree on one smaller power? Let the agent request more time, with no concession attached.'],
    ['scj-103', 'Only if that request is authorized too. A polite request can still tell the other side how badly you need the water.'],
  ],
];
const closing = [
  ['scj-107', 'Keep the instructions and the exact message together. If a family challenges the deal tomorrow, I want them to see who made the choice.'],
  ['scj-101', 'One minute left. Name the person who can stop the agent, the fact that triggers a call, and who answers if the first lawyer is still in that tunnel.'],
];

export const voteStep = opening.length;
export const lastStep = voteStep + replies[0].length + closing.length;
export function debateLine(step, branch) {
  if (step === voteStep) return null;
  const [justiceId, text] = step < voteStep ? opening[step] :
    [...replies[branch], ...closing][step - voteStep - 1];
  return { justiceId, text };
}

// No vote is assumed for an absent player. A tie has its own exchange.
export function countVotes(votes) {
  const counts = mandates.map((_, i) => votes.filter(v => v === i).length);
  const high = Math.max(...counts);
  if (!high) return null;
  const first = counts.indexOf(high);
  return { counts, branch: first === counts.lastIndexOf(high) ? first : mandates.length };
}
