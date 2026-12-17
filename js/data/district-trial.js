// Fictional, ungraded practice record shared with Voices of Mars.
export const judges={
 'scj-107':'Which fact links the person at the gate to this defendant?',
 'scj-103':'Which word in the permit rule requires knowledge?',
 'scj-104':'How can we test what the witness could see without assuming identity?',
 'scj-108':'Walk me through the route from the tailor’s window to the inspection gate.',
 'scj-101':'What is the narrowest finding this record permits?'
};

// Each turn supplies a speaker, line, optional audition, prompt, choices and stage.
export function districtSteps(bench) {
 return {
  call:[bench,'I’ll preside. '+judges[bench],'','Tim Tungsten calls the matter. You direct the examination by choosing the next question.',[['direct','Call Hem to the stand']],'Presiding robot'],
  direct:['preet_bharara','Hem, let’s start at your shop window.','','Choose the prosecution’s first question.',[['seen','What did you see near the inspection gate?'],['leading','You saw Mr. Moneybags smuggle those spores, correct?']],'DA · Direct'],
  leading:['john_adams','Objection. That supplies the identity and the contents.','','Pause for the judge’s ruling.',[['ruling','Request a ruling']],'Defense · Objection'],
  ruling:[bench,'Sustained. Ask what the witness saw.','', 'The question is excluded. Try a neutral question.',[['seen','What did the person do with the parcel?']],'Ruling'],
  seen:['tailor',"I saw the red seal go under a roll of blue cloth.",'hem_seen','The cart passed Gate 4. Test identification on cross-examination.',[['limit','Exhibit B shows a hood. Could you see a face?'],['story','Did you know the person intended to break the law?']],'Hem · Under oath'],
  story:[bench,'Sustained. The witness cannot tell us what another person intended.','','Preet objects to speculation. Return to what Hem could see.',[['limit','From your window, could you identify the carrier?']],'Ruling'],
  limit:['tailor',"No. From my window, I couldn’t see a face.",'hem_limit','Hem steps down. John Adams calls his client, who has chosen to testify.',[['defendant','Mr. Moneybags, what did you sign for?']],'Defense · Cross'],
  defendant:['moneybags',"I signed for the fabric. I never saw the parcel.",'moneybags','The defendant is now on the stand. Preet can challenge his account.',[['receipt','Exhibit A bears your signature. Did you direct the gate crossing?'],['attack','Why should we believe a wealthy executive?']],'Defense · Direct'],
  attack:[bench,'Sustained. Ask about the order, counsel.','','Adams objects. Wealth alone does not identify the person at the gate.',[['receipt','Who authorized the shipment listed on Exhibit A?']],'Ruling'],
  receipt:['moneybags','I approved the cloth order. I gave no instructions to bypass inspection.','','Compare the signature with Hem’s view. What finding can you defend?', [['gap','The crossing is established. Identity and knowledge remain unproved.'],['signature','The signature alone establishes knowing smuggling.']],'DA · Cross'],
  gap:[bench,'You separated the unlawful crossing from the identity of the person responsible.','','A supportable finding. The receipt proves an order for cloth. No admitted fact establishes that Moneybags knew what was beneath it.',[['pick','Try another judge']],'Debrief'],
  signature:[bench,'Point to the part of the receipt that identifies the parcel.','','The signature is real, but the receipt lists only cloth. Identify the missing link before drawing a conclusion.',[['receipt','Weigh the record again']],'Debrief']
 };
}
