import { ETHICS_ATLAS } from './ethics-atlas.js';
import { US_PACKS, STUDY_PACKS } from './us-questions.js';
import { SCENARIOS } from './ethics.js';
import { CANADA_SCENARIOS } from './canada.js';

// Keep the desk, BarMail and question totals aligned with the actual pool.
// Mixed is the default after the opening MPRE cases.
const ALL = [...SCENARIOS, ...CANADA_SCENARIOS];
const existing = [
  { id: 'ca', label: 'California', sourceType: 'california-style', note: 'Original California professional-responsibility questions.' },
  { id: 'ny', label: 'New York', sourceType: 'new-york-style', note: '28 workplace emails and five short New York dilemmas.' },
  ...US_PACKS, ...STUDY_PACKS,
];
const states = ETHICS_ATLAS.places.map(({code:id,name:label})=>{
  const previous=existing.find(p=>p.id===id);
  const pack=previous || {id,label,sourceType:'us-'+id,studyOnly:true,note:'Three fictional office emails covering all three levels.'};
  const scored=pack.studyOnly ? 0 : ALL.filter(s=>s.sourceType===pack.sourceType).length;
  const studyCount=(pack.count||0)+3;
  return {...pack, state:true, review:'pending', scored, studyCount, count:scored+studyCount};
}).sort((a,b)=>a.label.localeCompare(b.label,'en'));

export function packSummary(pack) {
  if (!pack.state) return pack.count+' questions';
  return (pack.scored ? pack.scored+' scored + ' : '')+pack.studyCount+' ungraded';
}

export const PRACTICE_PACKS = [
  { id: 'mixed', label: 'Mixed practice', sourceType: null, note: 'Rotate through scored packs. Check the jurisdiction on each email.' },
  { id: 'mpre', label: 'US MPRE-style', sourceType: 'mpre-style', note: 'Model-rule and exam-style study, not a state-specific pack.' },
  ...states,
  { id: 'canada', international: true, label: 'Canada', sourceType: 'canada-style', review: 'pending', note: '25 questions + 5 emails · Ontario, BC and Saskatchewan · Practitioner review: pending.' },
  { id: 'sqe', international: true, label: 'England & Wales SQE-style', sourceType: 'sqe-style', note: 'Original ethics questions for England and Wales. Five correct answers earn the powdered wig.' },
  { id: 'juris', label: 'LawScape original dilemmas', sourceType: 'lawscape', note: 'Fictional office dilemmas with their original mixed Arizona/Nevada rule labels.' },
].map(pack => ({ ...pack, count: pack.count ?? ALL.filter(s => !pack.sourceType || s.sourceType === pack.sourceType).length }));

export const practicePack = id => PRACTICE_PACKS.find(pack => pack.id === id) || PRACTICE_PACKS[0];
export const packIdForSourceType = sourceType => PRACTICE_PACKS.find(pack => pack.sourceType && pack.sourceType === sourceType)?.id || null;
