// Build the graded emails from the editable jurisdiction files. Only the
// citations and source URLs travel to the account service, not the rule books.
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { RULE_LIBRARY } from '../js/data/rules.js';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const sources = JSON.parse(await read('content/references/us/sources.json'));
const scenarios = [];
const packs = [];
for (const { code, tabLabel: jurisdiction, id, citation, snapshot, publisher } of Object.values(sources)) {
  const shelf = RULE_LIBRARY.find(s => s.id === id);
  const sourceType = id + '-style';
  const localSourceFile = 'content/questions/us/' + code + '.md';
  const [intro, ...cases] = (await read(localSourceFile)).trim().split(/^## /m);
  assert.ok(shelf?.code === code && cases.length, localSourceFile);
  const note = intro.trim().split('\n').at(-1);
  packs.push({ id: code, label: jurisdiction, sourceType, review: 'pending', note });
  for (const block of cases) {
    const [header, sender, body, right, first, second, explanation, ...extra] = block.trim().split(/\n+/);
    const [slug, level, cite, subject] = header.split(' | ');
    const [from, role] = sender.split(' | ');
    const number = cite.split('(')[0];
    const authority = shelf.rules.find(r => r.number === number);
    const difficulty = Number(level);
    const key = code + '_' + slug;
    assert.match(slug, /^[a-z0-9_]+$/);
    assert.ok(!extra.length && subject && from && role && body && explanation && [1,2,3].includes(difficulty), header);
    assert.ok(authority?.text && !/reserved|deleted|repealed/i.test(authority.title), header);
    assert.match(cite, /^\d+\.\d+[A-Z]?(?:\([a-z0-9]+\))*$/, header);
    let section = authority.text;
    for (const [marker] of cite.matchAll(/\([a-z0-9]+\)/g)) {
      const offset = section.indexOf(marker);
      assert.ok(offset >= 0, header);
      section = section.slice(offset + marker.length);
    }
    assert.ok(right.startsWith('+ '), header);
    const choices = [{ grade: 'correct', text: right.slice(2) }, ...[first, second].map(line => {
      const [text, why] = line.slice(2).split(' | ');
      assert.ok(line.startsWith('- ') && text && why, header);
      return { grade: 'wrong', text, why };
    })];
    assert.ok(choices[0].text && new Set(choices.map(c => c.text)).size === 3, header);
    scenarios.push({
      id: key, jurisdiction, sourceType, difficulty, gold: [0,35,45,60][difficulty],
      subject, from, role, body, choices, explanation,
      rule: citation + ' ' + cite + ' — ' + authority.title, ruleNumber: number, shelfId: shelf.id,
      sourceUrl: authority.url, officialSourceLabel: publisher, localSourceFile,
      sourceLabel: jurisdiction + ' questions and answer key',
      sourceNote: snapshot + '. Original practice exercise. Check later amendments. Independent practitioner review pending.',
    });
  }
}
assert.equal(new Set(scenarios.map(q=>q.id)).size, scenarios.length);
await writeFile(new URL('../js/data/us-questions.js', import.meta.url),
  '// Generated from content/questions/us by scripts/build-us-questions.mjs.\n'
  + 'export const US_PACKS = ' + JSON.stringify(packs, null, 2) + ';\n'
  + 'export const US_SCENARIOS = ' + JSON.stringify(scenarios, null, 2) + ';\n');
console.log('Built ' + scenarios.length + ' state questions from ' + packs.length + ' jurisdictions.');
