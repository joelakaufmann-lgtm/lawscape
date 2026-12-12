// The study indexes point to the questions' existing teaching notes. Keep
// these distinct from the published rules and from in-game grading.
import { RULE_LIBRARY } from './rules.js';
import { SCENARIOS } from './ethics.js';
import { CANADA_PACK } from './canada.js';
import { packIdForSourceType } from './practice-packs.js';

const mpre = {
  id: 'mpre', tabLabel: 'MPRE · Model rule index', citation: 'Model Rule', study: true,
  snapshot: 'LawScape study notes for the US MPRE-style pack',
  note: 'Search by topic or citation. These are explanations of fictional cases. ABA model rules and judicial conduct provisions are separate from state law. Check the exam guidance and applicable version.',
  officialUrl: 'https://www.ncbex.org/exams/mpre/preparing-mpre',
  resources: [
    { title: 'ABA Model Rules of Professional Conduct', href: 'https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/model_rules_of_professional_conduct_table_of_contents/' },
    { title: 'ABA Journal · Alternate access', href: 'https://www.abajournal.com/news/article/accessing-the-model-rules-during-the-aba-website-outage' },
  ],
  rules: SCENARIOS.filter(q => q.sourceType === 'mpre-style').map(q => ({
    number: q.rule, title: q.subject, text: q.explanation, url: q.sourceUrl,
  })),
};

const canada = {
  id: 'canada-practice', tabLabel: 'Canada · Provincial practice', citation: 'Canada', study: true,
  snapshot: CANADA_PACK.version,
  note: 'Ontario, British Columbia, Saskatchewan and related federal law. These summaries accompany the Canada exercises. Practitioner review is pending. See the separate FLSC shelf for the national model code.',
  officialUrl: 'canada-test/SOURCES.md',
  rules: CANADA_PACK.rules.map(rule => {
    const ref = rule.sourceRefs[0];
    return { number: rule.id, title: rule.title, text: [rule.summary, rule.limits, ref.locator].join('\n\n'),
      url: CANADA_PACK.sources.find(s => s.id === ref.id).url };
  }),
};

export const STUDY_SHELVES = [mpre, ...RULE_LIBRARY, canada];
export function shelfForPack(pack) {
  if (pack === 'canada') return canada.id;
  if (pack === 'sqe') return 'englandwales';
  if (pack === 'juris') return 'nevada';
  return RULE_LIBRARY.find(s => s.code && s.code === pack)?.id || mpre.id;
}

// The original California and New York emails sometimes cite multiple
// conduct rules. Exclude other authorities, such as NY court filing rules.
export function caseRules(scenario) {
  const code = packIdForSourceType(scenario.sourceType);
  const shelf = RULE_LIBRARY.find(s => s.code && s.code === code);
  if (!shelf) return [];
  const numbers = scenario.ruleNumbers || (scenario.ruleNumber ? [scenario.ruleNumber]
    : [...new Set(scenario.rule.split('Prof. Conduct ').at(-1).match(/\d+(?:\.\d+)+/g))]);
  return numbers.map(n => shelf.rules.find(r => r.number === n))
    .filter(r => r?.text).map(rule => ({ shelf, rule }));
}

export function searchShelf(shelf, query) {
  const prefix = shelf.citation.toLowerCase() + ' ';
  let q = query.toLowerCase().trim().replace(/\s+/g, ' ');
  if (q.startsWith(prefix)) q = q.slice(prefix.length);
  q = q.replace(/^(?:rule |§\s*)/, '');
  // A subsection lookup should open the full rule, including its exceptions.
  const cite = q.match(/^((?:\d+-)?\d+(?:\.\d+)*(?:-?[a-z])?)((?:\s*\([a-z0-9]+\))*)$/);
  return shelf.rules.filter(r => {
    if (!q) return true;
    if (cite && !shelf.study) {
      const number = r.number.toLowerCase().replace(/^\D+/, '');
      return cite[2] ? number === cite[1] : number.startsWith(q);
    }
    return [shelf.citation + ' ' + r.number, r.title, r.text].join(' ').replace(/\s+/g, ' ').toLowerCase().includes(q);
  });
}
