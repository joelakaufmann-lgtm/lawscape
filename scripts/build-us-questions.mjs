// Build graded and study emails separately from the editable jurisdiction files. Only the
// citations and source URLs travel to the account service, not the rule books.
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { RULE_LIBRARY } from '../js/data/rules.js';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const sources = JSON.parse(await read('content/references/us/sources.json'));
const manifest = JSON.parse(await read('content/questions/us/packs.json'));
const scenarios = [], studyCases = [], studyPacks = [];
const packs = [];
// For these four editions, nested labels start new paragraphs in the
// extract. Limit each search to its parent, including (1)(B) and (5)(ii).
function checkPath(text, path, header) {
  const labels = [...text.matchAll(/^\(([a-zA-Z0-9]+)\)/gm)].map(m => m[1]);
  let remaining = labels;
  for (const [depth, label] of path.entries()) {
    const i = remaining.indexOf(label);
    assert.ok(i >= 0, header + ' missing (' + label + ')');
    remaining = remaining.slice(i + 1);
    const next = depth === 0 ? String.fromCharCode(label.charCodeAt(0) + 1) : String(Number(label) + 1);
    const end = remaining.indexOf(next);
    if (end !== -1) remaining = remaining.slice(0, end);
  }
}

for (const [code, entry] of Object.entries(manifest)) {
  const { tabLabel: jurisdiction, id, citation, snapshot, publisher, sourceDigest } = sources[code];
  assert.equal(entry.sourceDigest, sourceDigest, 'Source changed. Recheck ' + code);
  // Only the original six predate the independent review requirement.
  const legacy = ['nv','tx','il','mn','oh','wa'].includes(code);
  assert.ok(['study', 'scored'].includes(entry.stage), code);
  if (!legacy && entry.stage === 'scored') {
    assert.ok(entry.review === 'approved' && entry.reviewRecord, 'Missing independent review for ' + code);
  }
  const studyOnly = entry.stage === 'study';
  const shelf = RULE_LIBRARY.find(s => s.id === id);
  const sourceType = id + '-style';
  const localSourceFile = 'content/questions/us/' + code + '.md';
  const [intro, ...cases] = (await read(localSourceFile)).trim().split(/^## /m);
  assert.ok(shelf?.code === code && cases.length, localSourceFile);
  const note = intro.trim().split('\n').at(-1);
  const pack = { id: code, label: jurisdiction, sourceType, review: entry.review, note };
  if (studyOnly) studyPacks.push({ ...pack, studyOnly, count: cases.length });
  else packs.push(pack);
  for (const block of cases) {
    const [header, sender, body, right, first, second, explanation, ...extra] = block.trim().split(/\n+/);
    const [slug, level, cite, subject] = header.split(' | ');
    const [from, role] = sender.split(' | ');
    const difficulty = Number(level);
    const key = code + '_' + slug;
    assert.match(slug, /^[a-z0-9_]+$/);
    assert.ok(!extra.length && subject && from && role && body && explanation && [1,2,3].includes(difficulty), header);
    const citations = cite.split(', ').map(pinpoint => {
      assert.match(pinpoint, /^(?:\d+-)?\d+\.\d+(?:-?[A-Z])?(?:\([a-zA-Z0-9]+\))*$/, header);
      const number = pinpoint.split('(')[0];
      const authority = shelf.rules.find(r => r.number === number);
      assert.ok(authority?.text && !/reserved|deleted|repealed|abrogated|aspirational/i.test(authority.title)
        && !(code === 'me' && number === '7.2-A'), header);
      const path = [...pinpoint.matchAll(/\(([a-zA-Z0-9]+)\)/g)].map(m => m[1]);
      if (!legacy) checkPath(authority.text, path, header);
      else {
        // Older sources also have inline lists.
        let section = authority.text;
        for (const part of path) {
          const marker = '(' + part + ')';
          const offset = section.indexOf(marker);
          assert.ok(offset >= 0, header);
          section = section.slice(offset + marker.length);
        }
      }
      return { number, path };
    });
    const ruleNumbers = [...new Set(citations.map(c => c.number))];
    const [number] = ruleNumbers;
    const authority = shelf.rules.find(r => r.number === number);
    assert.ok(right.startsWith('+ '), header);
    const choices = [{ grade: 'correct', text: right.slice(2) }, ...[first, second].map(line => {
      const [text, why] = line.slice(2).split(' | ');
      assert.ok(line.startsWith('- ') && text && why, header);
      return { grade: 'wrong', text, why };
    })];
    assert.ok(choices[0].text && new Set(choices.map(c => c.text)).size === 3, header);
    (studyOnly ? studyCases : scenarios).push({
      ...(!legacy ? { studyOnly, citations, ruleNumbers } : {}),
      id: key, jurisdiction, sourceType, difficulty, gold: studyOnly ? 0 : [0,35,45,60][difficulty],
      subject, from, role, body, choices, explanation,
      rule: citation + ' ' + cite + (ruleNumbers.length === 1 ? ' — ' + authority.title : ''), ruleNumber: number, shelfId: shelf.id,
      sourceUrl: authority.url, officialSourceLabel: publisher, localSourceFile,
      sourceLabel: jurisdiction + ' questions and answer key',
      sourceNote: snapshot + '. Original practice exercise. Check later amendments.'
        + (entry.review === 'pending' ? ' Independent practitioner review pending.' : ''),
    });
  }
}
const all = [...scenarios, ...studyCases];
assert.equal(new Set(all.map(q=>q.id)).size, all.length);
const header = '// Generated from content/questions/us by scripts/build-us-questions.mjs.\n';
const emit = (name, data) => 'export const ' + name + ' = ' + JSON.stringify(data, null, 2) + ';\n';
await writeFile(new URL('../js/data/us-questions.js', import.meta.url),
  header + emit('US_PACKS', packs) + emit('STUDY_PACKS', studyPacks) + emit('US_SCENARIOS', scenarios));
// Keep study questions and reference books out of the server-side grading graph.
await writeFile(new URL('../js/data/study-cases.js', import.meta.url), header + emit('STUDY_CASES', studyCases));
console.log('Built ' + scenarios.length + ' scored and ' + studyCases.length + ' ungraded state questions.');
