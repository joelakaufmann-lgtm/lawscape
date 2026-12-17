// Manual editorial refresh. Read the exact Git objects, so local drafts in the
// creator checkout can never leak into the game. No network in a normal build.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';

const [checkout, sha] = process.argv.slice(2);
assert.ok(checkout && /^[a-f0-9]{40}$/.test(sha), 'Usage: node scripts/refresh-atlas.mjs CREATOR_PATH SHA');
const root = resolve(checkout);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', sha+'^{commit}'), sha);
const snapshot = git('show', '-s', '--format=%cs', sha);
const read = file => git('show', sha+':'+file);
const files = new Set(git('ls-tree','-r','--name-only',sha,'example-skills','wiki').split('\n'));
function checkFile(path) { assert.ok(files.has(path), path); }
function wikiEntry(code,status) {
  checkFile('example-skills/ethics-check-'+code+'/BUILD-NOTES.md');
  checkFile('example-skills/ethics-check-'+code+'/SKILL.md');
  const entry=read('wiki/jurisdictions/'+code+'.md').split('\n---')[0];
  assert.equal(entry.match(/^code: (.+)$/m)?.[1],code);
  assert.equal(entry.match(/^coverage: (.+)$/m)?.[1],status, code);
  return entry;
}
const catalogue = read('example-skills/README.md');
const entries = new Map([...catalogue.matchAll(/\]\(ethics-check-([a-z]{2})\/\) \| (Complete|Partial) \| (.+) \|$/gm)]
  .map(([,code,status,summary]) => [code,{status,summary}]));
assert.equal(entries.size, 56);
// Keep the labelled locators only. Reports may point to historical texts,
// secondary publications or search pages rather than the full instrument.
const reviews=new Map();
for(const [,code,label,url] of read('wiki/coverage/index.md').matchAll(/^\| \[.+?\]\(\.\.\/jurisdictions\/([a-z]{2})\.md\) \| \[(.+?)\]\((https:\/\/.+?)\) —/gm)){
  assert.ok(entries.has(code)&&!reviews.has(code),code);
  assert.equal(new URL(url).protocol,'https:');
  reviews.set(code,{label,url});
}
assert.equal(reviews.size,47);
const publishers = {
  md:'https://www.mdcourts.gov/attygrievance/rules',
  ok:'https://www.oscn.net/applications/oscn/Index.asp?ftdb=STOKST05&level=1',
  sc:'https://www.sccourts.org/resources/judicial-community/court-rules/',
  vi:'https://www.vicourts.org/rules',
  vt:'https://www.vtcourts.gov/attorneys/rules',
};
const places=ETHICS_ATLAS.places.map(({code,name,publisher})=>{
  const {status,summary}=entries.get(code);
  const wiki=wikiEntry(code,status);
  const opinions=wiki.match(/^opinions: (.+)$/m)?.[1];
  assert.ok(['Texts','Index only','No texts'].includes(opinions), code);
  const path='ethics-check-'+code+'/references/'+(code==='nv'?'nrpc':'rpc')+'.md';
  checkFile('example-skills/'+path);
  const unconfirmed=/Descrybe|unconfirmed/i.test(summary);
  return {name,code,status,path,publisher:publishers[code]||publisher,opinions,review:reviews.get(code),...(unconfirmed?{unconfirmed}: {})};
});

const index = read('example-skills/INTERNATIONAL.md');
const guides = [];
for (const [,code] of index.matchAll(/\]\(ethics-check-([a-z-]+)\/SKILL.md\)/g)) {
  const source = read('references/international/' + code + '.md');
  const name = source.match(/^# (.+)$/m)[1];
  const roles = [...source.matchAll(/^## [\w-]+ \| (.+)$/gm)].map(m => m[1]);
  assert.ok(roles.length && !guides.some(g => g.code === code), code);
  const wiki=wikiEntry(code,'Source guide');
  const lessons=Number(wiki.match(/^lessons: "(\d+)"$/m)?.[1]);
  assert.ok(Number.isInteger(lessons), code);
  assert.equal(Number(wiki.match(/^roles: "(\d+)"$/m)?.[1]),roles.length,code);
  guides.push({ code, name, roles, lessons });
}
assert.equal(guides.length, 40);
assert.equal(guides.flatMap(g => g.roles).length, 56);
checkFile('example-skills/INTERNATIONAL-PRINCIPLES.md');
checkFile('wiki/topics/index.md');
await writeFile(new URL('../js/data/ethics-atlas.js', import.meta.url),
  '// Reference inventory from ethics-check-skill-creator. Status describes file coverage only.\n' +
  'export const ETHICS_ATLAS = ' + JSON.stringify({ sha, snapshot, places, guides }, null, 2) + ';\n');
