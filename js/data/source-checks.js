// Original, ungraded research exercises about the Ethics Check snapshot.
// Each answer concerns source selection or a documented coverage limit.
// The reader links to the corresponding build notes at ETHICS_ATLAS.sha.
export const SOURCE_CHECKS = [
  {
    code:'sc', title:'The missing opinion',
    question:'Linda wants a quotation from South Carolina advisory opinion 25-01. The library has its number and a conduct rule. What can you send?',
    options:['A quote reconstructed from the rule','A locator and a request for the original opinion','A quote attributed to the court'],
    correct:1,
    explanation:'The South Carolina package lists selected opinion identifiers. For the actual words, get the Bar publication and check its status. A rule and an advisory opinion have different authors.',
  },
  {
    code:'ok', title:'Two links, one number',
    question:'Your Oklahoma research turns up opinion links ending in 242 and 242-2. Their subjects differ. Which one belongs in your memo?',
    options:['The longer address must be a revision','The shorter address must be the official copy','Check the issuer, topic, date and revision history of both originals'],
    correct:2,
    explanation:'The index records web addresses. A suffix alone cannot tell you whether these publications are related or which remains in effect.',
  },
  {
    code:'md', title:'A deadline in dispute',
    question:'Two Maryland orders in the research file print different lists under Rule 19-728(c). Your colleague wants a response date. What should go on the file?',
    options:['Flag the conflict and check the orders, erratum and applicable text','Use the deadline in the file with the later download date','Average the two possible dates'],
    correct:0,
    explanation:'The Maryland build notes flag an unresolved discrepancy. Reconcile the official sources and the facts that start the clock before calculating a deadline.',
  },
  {
    code:'vt', title:'The lateral hire',
    question:'A Vermont conflicts memo relies on an old rule compilation. The package also points to later changes. How should you check a transfer of client information?',
    options:['Search only the historical PDF','Establish the conduct date and reconcile amendments with the official rule','Use the rule from the lawyer’s previous office'],
    correct:1,
    explanation:'The Vermont package separates historical text from amendment leads. Review the later confidentiality provisions and their effective dates before relying on the earlier compilation.',
  },
  {
    code:'vi', title:'Which islands?',
    question:'The client is in Tortola, but the file concerns conduct before a territorial court in the U.S. Virgin Islands. Where should you start?',
    options:['Use the British Virgin Islands guide alone','Treat VI as a shared code for both territories','Start with VI, then check the lawyer’s admissions and any other forum'],
    correct:2,
    explanation:'VI locates the U.S. Virgin Islands entry. VGB locates a separate British Virgin Islands guide. The client’s address alone cannot settle which regulators or rules apply.',
  },
  {
    code:'nv', title:'The green check',
    question:'The Nevada example is marked Complete. Your draft concerns a later year than the bundled edition. Which step still matters?',
    options:['Compare the official editions and amendment orders for the relevant dates','Treat the package date as the legal effective date','Skip the rule check because opinions are bundled'],
    correct:0,
    explanation:'Complete describes categories of material in the example. Check the dates of both conduct and court rules separately. Record any unresolved differences.',
  },
  {
    code:'ky', title:'A hole in the file',
    question:'The Kentucky connector copy skips the safekeeping provision you need. A search turns up two different rule numbers. How do you handle the gap?',
    options:['Copy a model rule with the nearest number','Confirm numbering and text with the court, or identify the missing authority','Assume there is no safekeeping rule'],
    correct:1,
    explanation:'The creator flags an unconfirmed extract and missing material. Verify the official contents, operative text and effective date before using a quotation.',
  },
  {
    code:'hkg', title:'Two professional tracks',
    question:'A Hong Kong solicitor and a barrister want separate checks on a shared brief. How should you use the project’s research guides?',
    options:['Use one mainland practice guide for both','Download both publishers’ sites for an offline search','Choose each profession separately and consult publications live'],
    correct:2,
    explanation:'Follow the live-only project rule for Hong Kong. Keep citations and original lessons only. Confirm the lawyer’s role, regulator, forum and conduct date for each inquiry.',
  },
  {
    code:'are-difc', title:'A Dubai letterhead',
    question:'Widget’s new adviser works in Dubai. A draft assumes that the DIFC Courts guide applies. What fact would you look for first?',
    options:['The court handling the matter and the adviser’s registration and role','The address on the firm’s stationery','The currency used on the invoice'],
    correct:0,
    explanation:'The directory separates the DIFC, ADGM and onshore tracks. Check the actual forum and practitioner status, then investigate any overlapping home or host duties.',
  },
  {
    code:'gbr-ew', title:'Before the broadcast',
    question:'MBC finds an old disciplinary ruling in England and Wales. The record mentions a later appeal. What should you do before reporting a finding?',
    options:['Read the initial PDF on air','Check the tribunal register, appeal and final orders','Assume every appeal overturns the ruling'],
    correct:1,
    explanation:'Trace the result through later orders. Separate an allegation, a finding and a sanction. Confirm what still stands and check any publication restrictions.',
  },
];
