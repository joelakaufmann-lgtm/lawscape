// The authored record stays compact in the Worker. The browser and private
// review queue expand exactly the same question and source information.
import { ETHICS_ATLAS } from './ethics-atlas.js';
import { practicePack } from './practice-packs.js';

const staff = [
  ['Mia Vale','Litigation associate'],
  ['Riley Chen','Case coordinator'],
  ['Linda Firestone','Supervising partner'],
];
const exceptions = {
  az: 'Verify the historical Arizona excerpt against the applicable edition.',
  co: 'Check the amendment notes and current Colorado text, especially Rule 5.3.',
  vt: 'Compare the Vermont compilation with later amendment orders.',
  ky: 'Kentucky connector text is unconfirmed. Check the dated safekeeping extract separately.',
  mo: 'Unconfirmed connector copy. Compare the official Missouri rule and its effective date.',
  nj: 'Unconfirmed connector copy. Compare the official New Jersey rule and its effective date.',
  dc: 'Consult the D.C. Bar publication for the operative text.',
  pr: 'English exercise. Verify the Spanish original and transition provisions.',
  mp: 'Check the local disciplinary text and later orders for the applicable date.',
  ok: 'Verify the Oklahoma working copy with the court.',
};
const root='https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/'+ETHICS_ATLAS.sha+'/example-skills/';
export function officeEmail([code, difficulty, citation, topics, subject, body, answer, first, second, explanation]) {
  const place=ETHICS_ATLAS.places.find(p=>p.code===code);
  const pack=practicePack(code);
  const [from,role]=staff[difficulty-1];
  const file=code==='ky' && citation.includes('1.15') ? 'safekeeping'
    : code==='mp' ? 'discipline-2019' : code==='ri' && citation==='1.1' ? 'series-review' : null;
  const sourceUrl=code==='dc'
    ? 'https://www.dcbar.org/For-Lawyers/Legal-Ethics/Rules-of-Professional-Conduct/Client-Lawyer-Relationship/Communication'
    : place.publisher;
  return {
    id:code+'_office_'+difficulty, office:code, studyOnly:true, difficulty, gold:0,
    sourceType:pack.sourceType, jurisdiction:place.name, topics:topics.split(' '), subject, body, from, role,
    choices:[{grade:'correct',text:answer}, ...[first,second].map(text=>({grade:'wrong',text}))],
    explanation, rule:place.name+' · '+(/^\d/.test(citation) && code!=='nm' ? 'Rule ' : '')+citation,
    ruleNumbers:[citation.replace(/^(§ |ER |NRPC |RPC |TDRPC )/,'').split('(')[0]],
    sourceUrl, officialSourceLabel:'Publisher', localSourceFile:'content/questions/us/barmail.md',
    sourceLabel:'U.S. office files and answer key',
    authorityUrl:root+(file?'ethics-check-'+code+'/references/'+file+'.md':place.path),
    sourceNote:'Ungraded · Pending independent legal review. Ethics Check snapshot '+ETHICS_ATLAS.snapshot+'. '+
      (exceptions[code] || 'Check the original text, applicable date and later changes.'),
  };
}
