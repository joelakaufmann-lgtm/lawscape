// Deposition practice: one fictional file and the scripted questions for it.
// Everything here is synthetic. The rules that play the file live in
// js/deposition.js; the panel that shows it lives in js/ui/deposition.js.
//
// Two modes share the file:
//   defend — opposing counsel examines your witness; you object or let it pass.
//   take   — you examine the other side's witness; opposing counsel objects to
//            questions with a flaw and you withdraw or press on.
//
// Depositions have no judge in the room, so an "objection" is a short statement
// for the record: it preserves the point, the witness still answers, and only
// privilege (or a court's limit) justifies an instruction not to answer. Which
// words preserve what depends on the rules the deposition is taken under:
// DEPOSITION_RULES below holds the two sets the table offers.

export const OBJECTIONS = {
  form: {
    label: 'Objection — form',
    short: 'Form',
    kind: 'form',
    note: 'Vague, compound, argumentative, or assumes facts not in evidence. Form objections must be made at the deposition or they are waived.',
  },
  compound: {
    label: 'Objection — compound',
    short: 'Compound',
    kind: 'form',
    note: 'More than one question at once, so no answer can be tied to either. A defect of form, named specifically.',
  },
  argumentative: {
    label: 'Objection — argumentative',
    short: 'Argumentative',
    kind: 'form',
    note: 'The question argues with the witness, or assumes facts not in evidence, instead of asking for one fact. A defect of form, named specifically.',
  },
  speculation: {
    label: 'Objection — calls for speculation',
    short: 'Speculation',
    note: 'The witness is asked to guess at something outside their personal knowledge; the question lacks foundation.',
  },
  mischaracterizes: {
    label: 'Objection — mischaracterizes the testimony',
    short: 'Mischaracterizes',
    note: 'The question misstates what the witness said earlier. Say so briefly and let the record speak.',
  },
  privilege: {
    label: 'Objection — privilege',
    short: 'Privilege',
    kind: 'privilege',
    note: 'A communication with counsel for legal advice. The one ground on which you may instruct the witness not to answer.',
  },
};
export const OBJECTION_KEYS = Object.keys(OBJECTIONS);
OBJECTIONS.speculation.kind = 'form';
OBJECTIONS.mischaracterizes.kind = 'form';

// The rules a deposition can be taken under. `keys` are the objections the
// defending attorney may make; `formGeneric` says whether a bare "objection —
// form" preserves a defect of form or the specific ground must be named.
// Quotations are from the rule text (Fed. R. Civ. P. 30 and 32; Cal. Code Civ.
// Proc. § 2025.460).
export const DEPOSITION_RULES = {
  federal: {
    id: 'federal',
    label: 'Federal Rules of Civil Procedure',
    short: 'FRCP',
    formGeneric: true,
    keys: ['form', 'speculation', 'mischaracterizes', 'privilege'],
    manner: 'Fed. R. Civ. P. 30(c)(2): an objection “must be noted on the record, but the examination still proceeds; the testimony is taken subject to any objection,” and it “must be stated concisely in a nonargumentative and nonsuggestive manner.”',
    form: 'Fed. R. Civ. P. 32(d)(3)(B): an objection to “the form of a question or answer” or other matters “that might have been corrected at that time” is waived if “it is not timely made during the deposition.”',
    instruct: 'Fed. R. Civ. P. 30(c)(2): a person “may instruct a deponent not to answer only when necessary to preserve a privilege, to enforce a limitation ordered by the court, or to present a motion under Rule 30(d)(3).”',
    preserved: 'Fed. R. Civ. P. 32(d)(3)(A): an objection to “the competence, relevance, or materiality of testimony” is “not waived by a failure to make the objection before or during the deposition, unless the ground for it might have been corrected at that time.”',
    scope: 'Fed. R. Civ. P. 26(b)(1) limits discovery to “any nonprivileged matter that is relevant to any party’s claim or defense and proportional to the needs of the case”; a deposition “conducted in bad faith or in a manner that unreasonably annoys, embarrasses, or oppresses the deponent or party” can be stopped under Rule 30(d)(3).',
    sources: 'Fed. R. Civ. P. 26(b)(1), 30(c)(2), 30(d)(3) and 32(d)(3).',
  },
  california: {
    id: 'california',
    label: 'California Code of Civil Procedure',
    short: 'Cal. CCP',
    formGeneric: false,
    keys: ['compound', 'argumentative', 'speculation', 'mischaracterizes', 'privilege'],
    manner: 'Cal. Code Civ. Proc. § 2025.460(b): the deposition “shall proceed subject to the objection” unless the objecting party demands a suspension to seek a protective order; an objection with no specific ground preserves nothing.',
    form: 'Cal. Code Civ. Proc. § 2025.460(b): errors and irregularities “that might be cured if promptly presented are waived unless a specific objection to them is timely made during the deposition,” including those relating “to the form of any question or answer.” In California the objection names the defect: a bare “objection, form” is not a specific objection.',
    instruct: 'Cal. Code Civ. Proc. § 2025.460(a): privilege and work-product protection are “waived unless a specific objection to its disclosure is timely made during the deposition.” An instruction not to answer is reserved for privilege and work product; everything else proceeds subject to the objection (§ 2025.460(b)).',
    preserved: 'Cal. Code Civ. Proc. § 2025.460(c): objections “to the relevancy, materiality, or admissibility at trial of the testimony” are “unnecessary and are not waived by failure to make them before or during the deposition.”',
    scope: 'Cal. Code Civ. Proc. § 2017.010 allows discovery of any nonprivileged matter “relevant to the subject matter” that is itself admissible or “reasonably calculated to lead to the discovery of admissible evidence”; § 2025.420 and § 2025.470 let a party suspend the deposition for a protective order against bad-faith or oppressive examination.',
    sources: 'Cal. Code Civ. Proc. §§ 2017.010, 2025.420, 2025.460 and 2025.470.',
  },
};
export const DEPOSITION_JURISDICTIONS = Object.keys(DEPOSITION_RULES);

export const DEPOSITIONS = {
  demo: {
    id: 'demo',
    caption: 'Penrose v. Juris Stationers, Ltd.',
    // Opposing counsel is the same person on both sides of the file.
    counsel: { name: 'Avery Quill', role: 'Counsel for Penrose', look: { suit: '#4a3a5c', gender: 'nonbinary', skin: 1, hair: 2, hairStyle: 1, eye: 1, glasses: true } },
    court: 'State of Juris District Court · fictional',
    summary: 'A trial lawyer ordered forty custom binders for a trial. They arrived three days late and a day after the trial began. The lawyer sues for the cost of a rush replacement set; the stationer points to a clause capping damages at the price paid.',
    file: [
      'Exhibit 1 — Order form, March 3: forty tabbed trial binders, "deliver by March 14", price 320 gold.',
      'Exhibit 2 — Email from Juris Stationers, March 12, 9:14 a.m.: "The bindery is running two days behind."',
      'Exhibit 3 — Delivery slip: binders signed for on March 17. Penrose’s trial began March 16.',
      'Exhibit 4 — Capital Copies invoice, March 15: same-day binder set, 1,480 gold.',
      'Exhibit 5 — Terms of sale, clause 9: liability for late delivery is limited to the price paid.',
    ],
    defend: {
      side: 'You defend Juris Stationers. Opposing counsel, Avery Quill, examines your witness.',
      witness: { name: 'Dana Okafor', role: 'Operations Manager, Juris Stationers', look: { suit: '#5a6b4a', gender: 'female', skin: 4, hair: 0, hairStyle: 3, eye: 0 } },
      examiner: 'Avery Quill, counsel for Penrose',
      turns: [
        { q: 'Please state your name and your position at Juris Stationers.', flaw: null,
          answer: 'Dana Okafor. I manage operations: the schedule, the bindery floor and deliveries.',
          why: 'A plain background question. Nothing to object to.' },
        { q: 'You knew on March 12 that the order would be late, didn’t you?', flaw: null,
          answer: 'On March 12 I knew the bindery was behind. I sent the email that morning.',
          why: 'Leading questions are allowed when examining an adverse witness. An objection here only interrupts your own witness.' },
        { q: 'Why did your bindery fall behind, and who decided not to tell Mr. Penrose until March 12, and was that your decision?', flaw: 'form', ground: 'compound',
          answer: 'A laminator failed on the ninth, I think, and then the part, and I suppose it was my call to wait, or partly.',
          rephrase: 'Let me take those one at a time. Why did the bindery fall behind?',
          rephrasedAnswer: 'A laminator failed on March 9. The replacement part arrived on the 11th.',
          why: 'Three questions in one. A compound question is a defect of form, and defects of form are waived unless raised at the deposition.' },
        { q: 'What did Mr. Penrose’s paralegal tell you about how the trial was going?', flaw: null, cite: 'preserved',
          answer: 'She said the judge had moved the start date up. We did not know that when we took the order.',
          why: 'Hearsay goes to admissibility at trial and is preserved without an objection. The witness answers now; you argue it later.' },
        { q: 'Isn’t it true that your company always delivers late?', flaw: 'form', ground: 'argumentative',
          answer: 'No. I mean, not always. Sometimes things slip.',
          rephrase: 'How many deadlines did Juris Stationers miss last year?',
          rephrasedAnswer: 'Three, out of about four hundred orders.',
          why: '“Always” is argumentative and assumes facts not in evidence: a form objection, stated briefly.' },
        { q: 'After the complaint was served, what did you tell your company’s lawyer about the delay?', flaw: 'privilege',
          answer: 'I told our lawyer that the laminator log would show—',
          rephrase: 'Without telling me what you discussed with counsel: did you keep a laminator maintenance log?',
          rephrasedAnswer: 'Yes. It is kept on the bindery floor and I update it weekly.',
          why: 'A communication with counsel for legal advice is privileged. This is the one ground on which you instruct the witness not to answer.' },
        { q: 'How do you think the two-day delay affected Mr. Penrose’s trial?', flaw: 'speculation',
          answer: 'I imagine it was stressful. I don’t really know how trials work.',
          rephrase: 'Did anyone from Mr. Penrose’s office tell you how the binders were used at trial?',
          rephrasedAnswer: 'No. The next thing I heard from them was the complaint.',
          why: 'The witness has no personal knowledge of the trial. The question calls for speculation and lacks foundation.' },
        { q: 'Earlier you testified that you knew on March 9 the order would be late. Why didn’t you call him that day?', flaw: 'mischaracterizes',
          answer: 'I did not think it was late yet on the ninth. I don’t remember saying that.',
          rephrase: 'When did you first believe the March 14 date was at risk?',
          rephrasedAnswer: 'March 11, when the part had not arrived. I wrote the email the next morning.',
          why: 'The witness said she knew on March 12 that the bindery was behind. The question misstates prior testimony; say so for the record.' },
      ],
    },
    take: {
      side: 'You represent Juris Stationers and take the deposition of the plaintiff. Opposing counsel, Avery Quill, defends.',
      witness: { name: 'Morgan Penrose', role: 'Plaintiff · trial attorney', look: { suit: '#2b2b33', gender: 'male', skin: 2, hair: 3, hairStyle: 0, eye: 2, facialHair: 1 } },
      defender: 'Avery Quill, counsel for Penrose',
      topics: [
        { topic: 'Background', options: [
          { text: 'Please state your name and what you do.', flaw: null, answer: 'Morgan Penrose. I try civil cases, mostly contract disputes.' },
          { text: 'You are a lawyer who cuts corners, aren’t you?', flaw: 'form', ground: 'argumentative', why: 'Argumentative. The question picks a fight instead of asking for a fact.', answer: 'No.' },
          { text: 'Where do you work, how long have you worked there, and who do you report to?', flaw: 'form', ground: 'compound', why: 'Compound. Ask one question at a time so the answer is usable.', answer: 'Penrose & Co., nine years, nobody.' },
        ] },
        { topic: 'The order', options: [
          { text: 'What did you order from Juris Stationers on March 3?', flaw: null, answer: 'Forty tabbed trial binders with my exhibit list, to be delivered by March 14.' },
          { text: 'You never told anyone at Juris Stationers when the trial started, did you?', flaw: null, answer: 'The form says “trial binders”. I did not give a trial date, no.' },
          { text: 'Why would any reasonable person leave the order until March 3?', flaw: 'form', ground: 'argumentative', why: 'Argumentative and assumes facts. Ask when and why the order was placed.', answer: 'I had the exhibit list on March 2.' },
        ] },
        { topic: 'The delay', options: [
          { text: 'When did you first learn the order would be late?', flaw: null, answer: 'March 12, from the email. Exhibit 2.' },
          { text: 'What was the bindery manager thinking when she sent that email?', flaw: 'speculation', why: 'The witness cannot know another person’s thoughts. Ask what the email said and what the witness did.', answer: 'I have no idea.' },
          { text: 'Earlier you said you learned of the delay on March 9. What did you do that day?', flaw: 'mischaracterizes', why: 'The witness said March 12. Misstating testimony invites a correction and clouds the record.', answer: 'I did not say the ninth.' },
        ] },
        { topic: 'Damages', options: [
          { text: 'Walk me through Exhibit 4, the Capital Copies invoice.', flaw: null, answer: 'I paid 1,480 gold on March 15 for a same-day set of binders, so I would have something on the first morning of trial.' },
          { text: 'What did your own lawyer advise you about clause 9, the damages cap?', flaw: 'privilege', why: 'Advice from the witness’s lawyer is privileged. Counsel will instruct the witness not to answer; ask what the witness understood the clause to mean when signing.', answer: null },
          { text: 'How much would a jury award you for this?', flaw: 'speculation', why: 'Calls for speculation. Ask what the witness paid and why.', answer: 'Whatever is fair.' },
        ] },
        { topic: 'Mitigation', options: [
          { text: 'What did you do between the March 12 email and the first day of trial?', flaw: null, answer: 'I called Juris Stationers twice on the 12th and 13th, then placed the rush order on the 14th.' },
          { text: 'Did you call Juris Stationers, and did you call a competitor, and which came first?', flaw: 'form', ground: 'compound', why: 'Compound. Separate the calls and the order.', answer: 'Yes, yes, the stationer.' },
          { text: 'You chose the most expensive copier in town out of spite, didn’t you?', flaw: 'form', ground: 'argumentative', why: 'Argumentative. Ask which vendors the witness considered and why.', answer: 'They were the only shop that could do it the same day.' },
        ] },
      ],
    },
  },
};
