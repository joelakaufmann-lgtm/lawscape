// Classroom prompts for the marble busts. These are new questions, never
// quotations or predictions. The passage and attribution come from the report.
const lessons = {
  brail2: ['Why keep the money on hold?', 'Two claimants demand the same payment. Should the clerk release it today?', 'Who can file an action to establish ownership? A temporary hold gives the parties time to do that.', 'What should happen if the claimant lets the next term pass without filing?'],
  talbot: ['What did the papers fail to prove?', 'Where does Rutledge’s own paragraph end?', 'His paragraph addresses proof of intent, the vessel and restitution. The damages order that follows belongs to the Court.', 'One opinion supports attribution here. It cannot tell us how Rutledge usually approached citizenship.'],
  wiscart: ['Why did the route to review matter?', 'The losing party wants another look at every fact. Which procedure did it use?', 'Find the statute that opens the route for review. Which facts have already been found?', 'If a finding simply says fraud, what do you know about intent?'],
  marbury: ['Why did the requested writ fail?', 'A Mars official refuses to deliver a signed commission. Can the applicant come straight here?', 'A right to the commission leaves a separate question. Which provision gives this court authority to issue the writ?', 'What changes if the applicant starts in a court that can hear the claim?'],
  bridge: ['What did the old charter promise?', 'A second bridge cuts the first operator’s toll revenue in half. Is the franchise exclusive?', 'Look for the language that gives one operator the right to exclude a competitor. Lost revenue alone leaves that question open.', 'Would the answer change if the charter expressly barred a rival bridge for twenty years?'],
  mccardle: ['What changed after argument?', 'The legislature repeals the appeal provision while a case is pending. What else can counsel check?', 'Identify the exact route the repeal removed. Which earlier grants of authority remain in force?', 'How would you show that another route reaches this particular application?'],
  munn: ['Why did grain storage rates matter?', 'One warehouse controls the only oxygen dock. Which facts make its role public?', 'Trace the route each shipment takes. Can a grower reach the market without that warehouse?', 'If three competing docks open, what part of the analogy gets weaker?'],
  knight: ['What did the government seek to undo?', 'A company buys every refinery on Mars. Where does production end and trade begin?', 'Describe what the purchase controls. Then identify any agreement about shipments across borders.', 'How would an explicit promise to block shipments change that historical comparison?'],
  standard: ['How did the record support a remedy?', 'A fuel supplier buys its rivals over several years. Which transactions should we compare?', 'Trace the acquisitions and the resulting control together. What pattern would a single contract hide?', 'How could a decree break up that control while keeping ordinary deliveries going?'],
  tumey: ['Why look at the mayor’s finances?', 'The traffic judge gets a fee only after a conviction. Must the driver first prove actual bias?', 'Follow the money. What incentive does the payment structure create before anyone hears the evidence?', 'What changes if the judge receives a fixed salary and fines fund the town budget?'],
  near: ['What did the injunction prevent?', 'A court orders a paper to submit tomorrow’s edition before printing. What is being restrained?', 'Compare a sanction for yesterday’s article with an order that stops tomorrow’s publication. When does the order take effect?', 'Which words in the order decide whether an unrelated new article is covered?'],
  shoe: ['Why did the local sales activity matter?', 'A supplier sends salespeople here each week. Where did this particular dispute arise?', 'Connect the visits to the obligation the government wants to enforce. What did the salespeople actually do here?', 'What if the claim arose from a single shipment elsewhere?'],
  shelley: ['Where did the state come in?', 'Two parties agree to sell a home. A neighbor asks a judge to enforce a racially restrictive covenant. What changes?', 'A judicial order would put state power behind racial exclusion and prevent a willing sale. Identify precisely what the order would do.', 'Who could stop the sale without the court’s intervention?'],
  'brown-i': ['Why did equal buildings fall short?', 'Officials point to identical facilities but still assign schools by race. What does their comparison miss?', 'The comparison leaves out the injury of state-imposed racial segregation itself. Consider what it meant for children to be excluded by law.', 'Distinguish the decision on equality from the later proceedings on how to end segregation.'],
  nixon: ['How did the Court handle the tapes?', 'A prosecutor seeks one specific recording. Which parts of the request can a judge test?', 'Separate the need for the evidence from the privilege claim. How precisely has the prosecutor identified the material?', 'How could the court screen unrelated conversations before releasing evidence?'],
  lopez: ['Where did the chain of reasoning stretch?', 'Congress regulates possession near a school. How does the government connect that act to interstate commerce?', 'List every step between the local act and the national effect. Where does the argument depend on an assumption?', 'What evidence would a case-specific commercial element require?'],
};

export function chiefQuestions(guide) {
  const [first, scenario, , follow] = lessons[guide.source];
  return {
    turns: [first+' Consider '+guide.caption+'.', 'What does the record in '+guide.caption+' leave unresolved?'],
    hypotheticals: [scenario, follow],
    aiCases: ['An AI summarizes '+guide.caption+'. What should I check against the opinion?',
      'An AI uses this historical decision to predict a vote. What can the evidence actually support?'],
  };
}

export function chiefPractice(guide, index) {
  const [first, scenario, reply, follow] = lessons[guide.source];
  return {practice:true, mode:index && guide.count>1?'analogy':'record',
    question:[first,scenario,guide.count===1?'What are the limits of that evidence?':'What should I consider next?'][index],
    text:[guide.facts,reply,follow][index]};
}
