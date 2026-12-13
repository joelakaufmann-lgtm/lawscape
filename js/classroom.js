// The professor responds to key ideas, never scores free text or stores answers.
export const LESSON=[
  ['What did Widget promise to do with the mugs?',/ship|carrier|earth|send/i,'Good. Find the verb that changes in the second agreement.','Read the first clause again. Where must Widget hand over the mugs?'],
  ['Which verb changes the promise when the buyer wants them at the Mars dock?',/deliver|arrive|destination|mars|dock/i,'Yes. Delivery to the dock changes the destination term.','Look at “ship” and “deliver”. Which one requires arrival?'],
  ['What evidence would you want if the carrier says the mugs never left Earth?',/receipt|log|manifest|record|tracking|scan|lading|proof|witness/i,'Compare that evidence with the carrier’s own records.','What document or timestamp might show a handoff?'],
  ['The mugs disappeared in transit. What fact would you ask about next?',/when|where|ship|deliver|risk|carrier|term|breach|insur|loss|custody|who/i,'Now trace that fact back to the actual agreement.','Try asking when custody changed or where delivery was due.']
];
export function coldCall(name,index){
  const question=LESSON[index%LESSON.length][0];
  return name+', '+question[0].toLowerCase()+question.slice(1);
}
export function discuss(index,text){
  const [,match,response,hint]=LESSON[index%LESSON.length];
  if(/^\/?pass[.!]?$/i.test(text.trim()))return {next:index+1,reply:'Let’s pass this one along.'};
  return match.test(text)?{next:index+1,reply:response}:{next:index,reply:hint};
}
export const CLASS_TURN_MS=45000;
