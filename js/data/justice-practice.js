import { JUSTICE_SOURCES, justiceCitation } from './justice-sources.js';

// Authored prompts for the game's robots. Only a library passage can be a
// quotation. Keep the case, the new classroom hypothetical and the follow-up
// separate, including when two robots discuss different writings in one case.
import { chiefPractice } from './chief-lessons.js';
const exercises = {
  'scj-101':['jury','maximum','Suppose a disputed motive doubles the maximum sentence.','Who found the motive? Show me where that finding appears in the record.','Now keep the maximum unchanged. Which part of your argument depended on raising it?'],
  'scj-103':['testing','confrontation','Suppose a computer calls a recorded accusation reliable.','Tell me who had a chance to test the accusation and how.','What changes if counsel questioned the speaker under oath before trial?'],
  'scj-104':['history','marriage','Suppose a licensing office relies entirely on old marriage records.','What does past practice tell us, and what question about the couple remains?','If the office issues a license but the next state refuses recognition, what relief would you seek?'],
  'scj-106':['factors','threshold','Suppose a labor board relies on a single prediction of layoffs.','Take one factor at a time. What harm might occur before a hearing?','Change the timing. What if the employer has already scheduled demolition of the meeting hall?'],
  'scj-107':['justification','generalizations','Suppose an academy uses group averages to screen every applicant.','What did the academy decide about this particular applicant?','When did the academy first document its reason, before or after the challenge?'],
  'scj-108':['advisory','ranges','Suppose software supplies the sentencing range.','Walk me through what the judge can do with that recommendation.','What changes if the judge skips the recommendation entirely?'],
  'scj-109':['industry','reserved','Suppose the driver works for a bakery and spends every shift on the road.','Start with the driver’s work. What does the company label tell us about the route?','Give me the narrowest answer you need. Which issues could we leave for another day?'],
  'scj-110':['reply','reply','Suppose a plan participant receives a new pleading from the defense.','Look at the procedural option in this separate writing. What would a reply help clarify?','What should counsel check in the full opinion before treating a suggestion as a requirement?'],
  'scj-111':['defenses','allegations','Suppose employees cannot see the plan’s vendor contract.','Separate the allegations from the exemption. Who has access to the invoices?','If employees later obtain the invoices, what point can they now address directly?'],
  'scj-112':['harm','schedule','Suppose a transfer leaves pay intact but costs every weekend off.','Compare an ordinary week before and after the transfer. Where is the disadvantage?','Keep the schedule unchanged. What else in the work itself could counsel compare?'],
  'scj-113':['agreements','result','Suppose two sets of game terms name different decision makers.','Which text did the parties agree to, and when?','If the upgrade expressly replaces the earlier terms, which conflict remains?'],
  'scj-114':['harm','damages','Suppose an employee keeps the same salary after a discriminatory transfer.','Distinguish the injury described in this concurrence from the amount of a recovery.','How would you prove the amount if the only change was the shift assignment?'],
  'scj-115':['scope','editorial','Suppose a newspaper uses a program to choose its lead story.','Who chose the ranking criteria? Trace one decision back to an editor.','What if the program only sorts by upload time? How broad a challenge would you bring?'],
  'scj-116':['judge','reserved','Suppose later contest rules send disputes to court and earlier terms name an arbitrator.','Which agreement governs the contest? Start with who gets to answer that question.','If both agreements name the same forum, which question disappears?'],
};

export function practiceReply(id, index) {
  const guide = JUSTICE_SOURCES[id];
  if (guide.historical) return {...chiefPractice(guide,index),source:justiceCitation(id,guide.source)};
  const [first,second,scenario,question,follow] = exercises[id];
  return {
    practice:true,mode:index ? 'analogy' : 'record',
    question:['Which part of '+guide.short+' should I read?',scenario,scenario+' What should I consider next?'][index],
    text:[guide.facts+' Open Read exchange. Which words in the excerpt bear on those facts?',question,follow][index],
    source:justiceCitation(id,index===2 ? second : first),
  };
}
