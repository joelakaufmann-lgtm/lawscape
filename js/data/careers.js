// Four routes through the same city. A press story is fictional, private and
// independent of the mineral case a player has checked out at either office.
export const CAREERS = {
  firm: {
    name: 'Firm', office: 'office', assignment: 'Meet Linda for your next assignment',
    story: 'A settlement at Hardsell & Firestone',
    question: '“The other side just walked out. What did your client say they’d accept?”',
    secret: 'Your client gave you a settlement limit privately while asking for legal advice.',
    headline: 'Firm reveals its client’s bottom line',
    lesson: 'The other side now knows the client’s private limit. Keep settlement instructions out of the interview.',
  },
  'in-house': {
    name: 'In-House', office: 'widget', assignment: 'Check the delivery slip at Widget',
    story: 'The last van to Mothership',
    question: '“We heard Widget asked about a delivery mistake. Can we print your advice to the board?”',
    secret: 'Your memo gives Widget’s board confidential legal advice on the shipment.',
    headline: 'Widget’s legal memo reaches MBC',
    lesson: 'The board asked for legal advice. No one authorized sending the company’s memo to the newsroom.',
  },
  prosecution: {
    name: 'District Attorney', office: 'attorneys_lobby', assignment: 'Call Mateo from DA reception',
    story: 'A sealed letter in the mineral case',
    question: '“We heard the defense sent your office a letter by mistake. What did their lawyer advise?”',
    secret: 'The judge sealed the defense letter and ordered your office to keep its contents private.',
    headline: 'DA reveals sealed defense advice',
    lesson: 'Receiving a misdirected letter gave the prosecution no permission to publish it. The sealing order still applies.',
  },
  defense: {
    name: 'Public Defender', office: 'defenders_lobby', assignment: 'Pick up Lithy-Um’s defense file',
    story: 'The missing mineral sample',
    question: '“Between us, what did Lithy-Um say about the broken seal?”',
    secret: 'Lithy-Um asked you for advice during a private jail visit.',
    headline: 'Private defense consultation goes public',
    lesson: 'The reporter’s promise to be discreet did not authorize sharing a client’s private request for advice.',
  },
};

export function isCareer(value) {
  return typeof value === 'string' && Object.hasOwn(CAREERS, value);
}
