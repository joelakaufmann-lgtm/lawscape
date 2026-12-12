// Manual editorial refresh. Run with a reviewed local creator checkout and
// its full commit ID. The browser and production build need no network access.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';

const [checkout, sha] = process.argv.slice(2);
assert.ok(checkout && /^[a-f0-9]{40}$/.test(sha), 'Usage: node scripts/refresh-atlas.mjs CREATOR_PATH SHA');
const root = resolve(checkout);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sha);
assert.equal(git('status', '--porcelain', '--', 'example-skills', 'references/international'), '');
const read = file => readFile(resolve(root, file), 'utf8');
const catalogue = await read('example-skills/README.md');
const statuses = new Map([...catalogue.matchAll(/\]\(ethics-check-([a-z]{2})\/(?:STATUS\.md)?\) \| (Complete|Partial|Stub) \|/g)]
  .map(([,code,status]) => [code,status]));
assert.equal(statuses.size, 56);
const places = ETHICS_ATLAS.places;
for (const place of places) {
  const status = statuses.get(place.code);
  assert.ok(status, place.code);
  // Retain publisher overrides and previously flagged sources.
  if (place.code === 'hi') Object.assign(place, { name: 'Hawaiʻi', publisher: 'https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf' });
  if (place.code === 'mp') place.publisher = 'https://cnmilaw.gov/docs/lrc-uploads/2015/court_rule-r07-u72.pdf#page=6';
  if (status !== place.status) {
    place.status = status;
    place.path = 'ethics-check-' + place.code + (status === 'Stub' ? '/STATUS.md' : '/references/rpc.md');
  }
  await access(resolve(root, 'example-skills', place.path));
}

const index = await read('example-skills/INTERNATIONAL.md');
const guides = [];
for (const [,code] of index.matchAll(/\]\(ethics-check-([a-z-]+)\/SKILL.md\)/g)) {
  const source = await read('references/international/' + code + '.md');
  const name = source.match(/^# (.+)$/m)[1];
  const roles = [...source.matchAll(/^## [\w-]+ \| (.+)$/gm)].map(m => m[1]);
  assert.ok(roles.length && !guides.some(g => g.code === code), code);
  await access(resolve(root, 'example-skills/ethics-check-' + code + '/BUILD-NOTES.md'));
  guides.push({ code, name, roles });
}
assert.equal(guides.length, 40);
assert.equal(guides.flatMap(g => g.roles).length, 56);
await writeFile(new URL('../js/data/ethics-atlas.js', import.meta.url),
  '// Reference inventory from ethics-check-skill-creator. Status describes file coverage only.\n' +
  'export const ETHICS_ATLAS = ' + JSON.stringify({ sha, places, guides }, null, 2) + ';\n');
