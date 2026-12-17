// Only public menu choices cross the research boundary. Jurisdiction identifiers
// follow https://www.techieray.com/GlobalAIRegulationTracker/countrycodes.
export const MARKETS = (
  'AD AE AF AG AI AL AM AO AR AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ '+
  'CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET EU '+
  'FI FJ FK FM FO FR GA GB GD GE GF GH GI GL GM GN GP GQ GR GT GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT '+
  'JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MQ MR MS MT MU MW MX MY MZ '+
  'NA NC NE NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ '+
  'TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE YT ZA ZM ZW'
).split(' ');

export const MARKET_GROUPS = {
  CIS:'Commonwealth of Independent States', AFU:'African Union', BRICS:'BRICS', COE:'Council of Europe',
  EARFAI:'Eastern Africa AI Forum', LAC:'Latin America and Caribbean AI Council',
  CLAD:'Latin American Center for Development Administration', OECD:'OECD', SARFAI:'Southern Africa AI Forum', ASEAN:'ASEAN',
};
export const US_MARKETS = ('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO '+
  'MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY').split(' ').map(id=>'US-'+id);

export const TOPICS = {
  overview: ['All topics', 'Which body published the most recent item? Check whether it is a proposal, a law or guidance before relying on it.'],
  privacy: ['Privacy', 'Trace a personal detail from collection to deletion. Which organisation decides how it may be used?'],
  copyright: ['Copyright', 'Compare permission to read a work with permission to train on it. Where would you check each permission?'],
  transparency: ['Transparency', 'Who would need to know an AI system was involved? Find the event that would trigger a notice.'],
  safety: ['Safety', 'A model passes an internal safety test but fails in production. Look for an incident reporting rule and its scope.'],
  employment: ['Employment', 'Find the rule or guidance most relevant to hiring. Would it cover a tool that only recommends a shortlist?'],
  deepfake: ['Deepfakes', 'Check how the publisher defines synthetic media. Would the definition reach an edited recording?'],
  biometric: ['Biometrics', 'Would the same rule apply to matching a face to a badge and searching a crowd? Check the definitions.'],
  governance: ['Governance', 'Which decisions would require human review? Identify who is responsible for keeping the record.'],
};
export const SEARCH_LIMIT = 3;
const validMarkets = new Set([...MARKETS,...US_MARKETS,...Object.keys(MARKET_GROUPS)]);
export function regulatoryRequest(input) {
  if (!input || Object.keys(input).length!==2 || !validMarkets.has(input.country)
      || typeof input.topic!=='string' || !Object.hasOwn(TOPICS,input.topic)) return null;
  return {country:input.country,topic:input.topic};
}

export function regulatoryDay(now) {
  return Math.floor(now/86400000);
}
export function remainingSearches(record,now) {
  if (record?.day!==regulatoryDay(now)) return SEARCH_LIMIT;
  return Math.max(0, SEARCH_LIMIT-record.count);
}
