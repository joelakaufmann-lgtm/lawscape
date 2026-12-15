import { JUSTICE_SOURCES, justiceCitation } from './justice-sources.js';

// A question selects an authored note, never a model-generated holding. Each
// pin names the writing, including separate opinions, in the bench library.
const notes = [
  ['scj-103','testing',/\b(crawford|confrontation|cross examin\w*|testimonial|hearsay)\b/,
    'The prosecution played a recorded police interview. In Crawford, admitting that statement violated the accused’s confrontation right. Look for a prior opportunity to cross-examine the witness.'],
  ['scj-101','jury',/\b(apprendi|jur(y|ies|ors?)|statutory maximum|reasonable doubt)\b/,
    'Under Apprendi, a fact that increases the statutory maximum must go to the jury for proof beyond a reasonable doubt. The Court excepted the fact of a prior conviction.'],
  ['scj-108','advisory',/\b(booker|sentencing|guidelines)\b/,
    'Booker made the federal Sentencing Guidelines advisory. The sentencing judge still has to consider the Guidelines range.'],
  ['scj-109','industry',/\b(bissonnette|transportation workers?|delivery drivers?|truckers?|arbitration)\b/,
    'For the federal arbitration exemption, a transportation worker can qualify even if the employer is in a different industry. The Court left the drivers’ own eligibility open.'],
  ['scj-116','judge',/\b(coinbase|suski|conflicting (contracts|agreements)|arbitration|arbitrability)\b/,
    'One contract sent disputes about arbitration to an arbitrator. Another pointed to court. In Coinbase, the court had to decide which contract controlled.'],
  ['scj-106','factors',/\b(starbucks|mckinney|nlrb|injunctions?)\b/,
    'For the NLRB’s request for a preliminary injunction under §10(j), the judge had to use the four factors from Winter.'],
  ['scj-112','harm',/\b(muldrow|job transfers?|title vii|employment discrimination)\b/,
    'An employee challenging a discriminatory transfer under Title VII must show some harm to a term or condition of employment. The harm need not be significant.'],
  ['scj-111','defenses',/\b(cunningham|erisa|pension|retirement plans?)\b/,
    'In this ERISA case about plan service fees, the defendant had the burden of pleading and proving a §1108 exemption.'],
  ['scj-104','marriage',/\b(obergefell|marriage|marry|same sex)\b/,
    'Obergefell required states to license marriages of same-sex couples and recognize their lawful marriages from other states.'],
  ['scj-107','justification',/\b(united states v virginia|vmi|military institute|sex classifications?|equal protection)\b/,
    'Virginia had to give an exceedingly persuasive justification for excluding women from VMI. The Court rejected its defense of the admissions policy.'],
  ['scj-115','editorial',/\b(moody|netchoice|social media|content moderation|editorial judgment|first amendment)\b/,
    'The Court sent the social media cases back for further review. In a separate concurrence, Justice Barrett discussed editorial judgment and how a platform selects content.'],
].map(([id, pin, match, answer])=>{
  const {date,url}=JUSTICE_SOURCES[id];
  const report=url.match(/USREPORTS-(\d+)-(\d+)\.pdf$/);
  const note={...justiceCitation(id,pin),date,answer};
  const titles=[words(note.caption)];
  if(report)titles.push(report[1]+' u s '+report[2], report[1]+' us '+report[2]);
  return {match,note,titles};
});

function words(text){
  return text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}

export const CLERK_LIBRARY=notes.map(entry=>entry.note).sort((a,b)=>a.caption.localeCompare(b.caption));

export function clerkNotes(question) {
  const query=words(question);
  const named=notes.filter(({titles})=>titles.some(title=>(' '+query+' ').includes(' '+title+' ')));
  const rows=named.length?named:notes.filter(({match})=>match.test(query));
  return rows.slice(0,2).map(entry=>entry.note);
}
