// Jev selects a key. The corresponding answer, citations and game effects
// always belong to LawScape. Shelf text and links stay in the browser.
const ethics = (label, question, answer, rule, pattern) => ({label,question,answer,rule,pattern});
const court = (label, question, answer, source, pattern) => ({label,question,answer,source,pattern});
const faq = 'about/faq_general.aspx';
export const NPC_LESSONS = {
  professor: {
    confidence: ethics('Confidentiality','Can I share a client file with an AI tool?',
      'Start with who can read the upload, what they keep and why they need it. Keep client details out of the tool while you check authorization, safeguards and any applicable exception. Practice with a made-up file here.',
      '1.6',/confiden|secret|disclos|upload|share|ai tool|privacy/i),
    conflict: ethics('Current clients','Can I represent both sides of a dispute?',
      'List each client and what each wants. If winning for one hurts the other, pause before taking the work. Check whether the conflict can be waived at all before asking anyone for consent.',
      '1.7',/conflict|both sides|joint representation|two clients|waiver/i),
    former: ethics('Former clients','Can I take a case against a former client?',
      'Compare the old work with the new dispute. Identify any overlap, the interests now at stake and the confidential information you hold. Check the local former-client rule before accepting.',
      '1.9',/former client|ex.client|prior client/i),
    intake: ethics('Prospective clients','Does an initial consultation matter if I decline the case?',
      'Treat the intake as a separate ethics question. Record who approached you and screen for conflicts before hearing sensitive details. Look for limits on using information from the consultation.',
      '1.18',/prospective|intake|consultation/i),
    funds: ethics('Client funds','Where should I put a disputed settlement payment?',
      'Identify whose money you hold. Separate the disputed amount from any undisputed share, check the trust account rules and document the accounting before releasing funds.',
      '1.15',/trust account|commingl|safekeep|client money|client funds|settlement|escrow/i),
    fees: ethics('Fees','Can I charge a percentage of the recovery?',
      'Identify the type of case first. Look for limits on contingent fees, then check the required form, how expenses are handled and how the amount is calculated.',
      '1.5',/\bfees?\b|billing|billable|contingen|retainer/i),
    candor: ethics('Candor','What if I find a false statement in a filing?',
      'Preserve the filing and check exactly what is false, who made the statement and what you know. Read the tribunal rule for correction duties and how they interact with confidentiality.',
      '3.3',/candor|false|perjur|mislead|lied|fabricat/i),
    updates: ethics('Communication','My client wants an update. What should I explain?',
      'Explain what happened, the next deadline and which decision belongs to the client. Invite questions. Check the local communication rule for timing and the information a client needs.',
      '1.4',/communicat|client update|return.*call|keep.*inform/i),
    competence: ethics('Competence','How do I handle an unfamiliar assignment?',
      'List what you need to know, how much time remains and where you can get qualified help. If you cannot prepare in time, raise the problem before taking responsibility.',
      '1.1',/competen|unfamiliar|experience|qualif|training/i),
  },
  balam: {
    bench: court('The nine justices','Who sits on the U.S. Supreme Court?',
      'One Chief Justice and eight Associate Justices. John G. Roberts, Jr. is Chief Justice. In our courtroom, look for the Chief in the center.',
      'about/justices.aspx',/chief|how many|members|sits on|names|who are|who is|bench/i),
    review: court('Getting a case heard','What does a petition for certiorari do?',
      'It asks the Court to review a lower court decision. The Court receives thousands of petitions and selects a small fraction for oral argument.',
      faq,/certiorari|petition|review|choose|select.*case|appeal/i),
    argument: court('Oral argument','What happens at oral argument?',
      'Counsel highlight their strongest points and the justices question them directly. To follow a case, compare the hearing list with the questions the advocates actually faced.',
      'oral_arguments/oral_arguments.aspx',/oral|argu|advocate|hearing/i),
    decisions: court('Opinions','How do I read a U.S. Supreme Court opinion?',
      'Find the judgment first. Read the principal opinion for its reasoning, then compare any concurrences and dissents. A per curiam opinion has no named author.',
      'opinions/opinions.aspx',/opinion|dissent|concur|decision|per curiam|ruling/i),
    quorum: court('Quorum','Do all nine justices have to participate?',
      'Six justices make a quorum to decide a case. A justice who missed the argument can also listen to the recording and read the transcript.',
      faq,/quorum|all nine|missing|absent|participate/i),
    recordings: court('Listen to a case','Where can I listen to the advocates?',
      'Use the Court’s argument audio archive. Choose the term and find the case by name or docket number. For courtroom practice, listen for a question that changes the advocate’s next sentence.',
      'oral_arguments/argument_audio.aspx',/listen|audio|recording|replay|hear a case/i),
    recess: court('Mars recess','When can I meet a justice on Mars?',
      'At recess, four robots mingle on the floor, three visit chambers through the right door and two explore the dome. Choose Meet the justices to find one. The Mars court sits for one hour at 9 AM, 11 AM, 1 PM and 3 PM.',
      null,/recess|chambers|mars|dome|meet|schedule|hours/i),
  },
};

export function localLesson(role, question) {
  const options=Object.entries(NPC_LESSONS[role]);
  const exact=options.find(([,item])=>item.question.toLowerCase()===question.trim().toLowerCase());
  if(exact)return exact[0];
  const hits = options.filter(([,item])=>item.pattern.test(question));
  return hits.length===1 ? hits[0][0] : null;
}

// Map lesson topics to the state's own numbering. Check availability before
// showing any text, including in the partial Arizona snapshot.
export function localRuleNumber(code, number) {
  if (code==='ne') return '3-50'+number;
  if (code==='wa' && number==='1.15') return '1.15A';
  if (code==='tx') return ({'1.1':'1.01','1.4':'1.03','1.5':'1.04','1.6':'1.05','1.7':'1.06','1.9':'1.09','3.3':'3.03'})[number] || number;
  return number;
}
