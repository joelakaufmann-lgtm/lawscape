// The professor responds to key ideas, never scores free text or stores answers.
export const LESSON=[
  ['The carrier asks for your entire client file to trace the mugs. What would you check before sharing it?',/authori[sz]|permission|consent|confiden|disclos|privac|access|redact|scope|need|minimi/i,'Good. Identify the minimum information the carrier actually needs.','Who could read the file? Think about permission and access.'],
  ['What did Widget promise to do with the mugs?',/ship|carrier|earth|send/i,'Good. Find the verb that changes in the second agreement.','Read the first clause again. Where must Widget hand over the mugs?'],
  ['Which verb changes the promise when the buyer wants them at the Mars dock?',/deliver|arrive|destination|mars|dock/i,'Yes. Delivery to the dock changes the destination term.','Look at “ship” and “deliver”. Which one requires arrival?'],
  ['Widget and its buyer both ask you to sue the other. What issue would you raise?',/conflict|adverse|loyal|consent|oppos|interest|both sides/i,'Right. Compare each client’s objective before accepting work.','Could winning for one client harm the other?'],
  ['What evidence would you want if the carrier says the mugs never left Earth?',/receipt|log|manifest|record|tracking|scan|lading|proof|witness/i,'Compare that evidence with the carrier’s own records.','What document or timestamp might show a handoff?'],
  ['The client asks for a status report. What can you tell them before you know who lost the mugs?',/update|deadline|next|step|know|fact|status|uncertain|explain/i,'Yes. Distinguish what you know from what is still under investigation.','What is the next step or deadline?'],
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
