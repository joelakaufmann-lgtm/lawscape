// Rebuild just the planning tour. Run from any directory with Node 22.
// Supply a local ethics-check-skill-creator checkout as argument 1 to refresh
// the source links. No remote requests or changes to the game build.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { RULE_LIBRARY } from '../../js/data/rules.js';
import { CALIFORNIA_SCENARIOS, NEW_YORK_SCENARIOS } from '../../js/data/state-questions.js';
import { GLOBAL_CURRICULUM } from '../../js/data/jurisdictions.js';

const here = import.meta.dirname;
const sha = 'ef8fad0468770588c89f1f0e60f0db4c9bbf1aa6';
const read = file => readFileSync(resolve(here, file), 'utf8');
if (process.argv[2]) {
  const checkout = resolve(process.argv[2]);
  const fromGit = file => execFileSync('git', ['-C', checkout, 'show', sha + ':example-skills/' + file],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  const rows = [...fromGit('README.md').matchAll(/^\| ([^|]+?) \| .*?\(ethics-check-([a-z]{2})\/.*?\) \| (Complete|Partial|Stub) \|/gm)];
  const places = rows.map(([, name, code, status]) => {
    const path = 'ethics-check-' + code + '/' + (status === 'Stub' ? 'STATUS.md' :
      'references/' + (code === 'nv' ? 'nrpc' : 'rpc') + '.md');
    assert(fromGit(path).trim(), path);
    return { name, code, status, path };
  });
  assert.equal(new Set(places.map(p => p.code)).size, 56);
  assert.deepEqual(['Complete','Partial','Stub'].map(s => places.filter(p => p.status === s).length), [8,41,7]);
  writeFileSync(resolve(here, 'atlas.json'), JSON.stringify({ sha, places }, null, 2) + '\n');
}
const atlas = JSON.parse(read('atlas.json'));
assert.equal(atlas.sha, sha);
const cases = [CALIFORNIA_SCENARIOS.find(q => q.id === 'ca_17_san_luis_obispo_wrong_attachment'),
  NEW_YORK_SCENARIOS.find(q => q.id === 'ny_email_24_the_misdirected_albany_email')];
for (const q of cases) {
  assert.equal(q.choices.filter(c => c.grade === 'correct').length, 1);
  assert(q.rule.includes('4.4'));
}
const catalog = { atlas, cases, regions: GLOBAL_CURRICULUM.regions,
  shelves: RULE_LIBRARY.map(({id,title,citation,snapshot,note,officialUrl,rules}) =>
    ({id,title,citation,snapshot,note,officialUrl,rules})) };
// Keep the read-only snapshot inside the portable HTML, outside the game bundle.
// The tour also runs over HTTP with live imports of the game's content.
let html = read('index.html')
  .replace('<link rel="stylesheet" href="tour.css">', () => '<style>\n' + read('tour.css') + '\n</style>')
  .replace('<script src="tour.js"></script>', () =>
    '<script>\nwindow.previewData = ' + JSON.stringify(catalog).replaceAll('<', '\\u003c') + ';\n' + read('tour.js') + '\n</script>')
  .replace(/src="art\/(\w+\.png)"/g, (_, file) =>
    'src="data:image/png;base64,' + readFileSync(resolve(here,'art',file)).toString('base64') + '"');
const output = resolve(process.argv[3] || resolve(here, 'LawScape-Astra.html'));
writeFileSync(output, html);
console.log(output, catalog.shelves.reduce((n,s) => n + s.rules.length,0), 'entries,', atlas.places.length, 'U.S. source links');
