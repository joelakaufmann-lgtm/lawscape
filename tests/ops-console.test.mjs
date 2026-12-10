import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { splitBundle, orderModules, tokenizeLine, moduleStats, githubUrl, GITHUB_REPO, FEATURED, MODULE_NOTES, BUNDLE_PATH } from '../js/ops-console.js';
import { ZONES } from '../js/world/zones.js';

test('the operations console reads the real modules back out of the served bundle', () => {
  const modules = splitBundle(fs.readFileSync(new URL(`../${BUNDLE_PATH}`, import.meta.url), 'utf8'));
  assert.ok(modules.length >= 50, `${modules.length} modules`);
  const main = modules.find((module) => module.path === 'js/main.js');
  assert.ok(main && main.lines.length > 1000);
  assert.ok(main.lines[0].startsWith('// LawScape — main game module'), 'the indent is stripped');
  assert.ok(!main.lines.some((line) => /^Object\.assign\(exports/.test(line)), 'the bundler’s export shim is not shown');
  const ordered = orderModules(modules);
  assert.equal(ordered[0].path, 'js/main.js');
  assert.deepEqual(ordered.slice(0, FEATURED.length).map((module) => module.path), FEATURED);
  for (const path of Object.keys(MODULE_NOTES)) assert.ok(modules.some((module) => module.path === path), `${path} is in the bundle`);
  const stats = moduleStats(main);
  assert.ok(stats.lines > 1000 && stats.bytes > stats.lines && stats.functions > 100 && stats.comments > 20);
});

test('lines are coloured by token and the GitHub links point at the same file', () => {
  const tokens = tokenizeLine("const x = fn('a', 12); // note");
  assert.deepEqual(tokens.map((t) => t.t), ['kw', 'txt', 'fn', 'txt', 'str', 'txt', 'num', 'txt', 'com']);
  assert.deepEqual(tokens.map((t) => t.s).join(''), "const x = fn('a', 12); // note");
  assert.equal(tokenizeLine('`tpl ${a}`')[0].t, 'str');
  assert.equal(tokenizeLine('/* block */ let y').map((t) => t.t).join(','), 'com,txt,kw,txt');
  assert.equal(githubUrl('js/main.js'), `${GITHUB_REPO}/blob/main/js/main.js`);
  assert.equal(githubUrl(), GITHUB_REPO);
  const desk = ZONES.datacenter.props.find((prop) => prop.type === 'consoledesk');
  assert.equal(desk.interact.action, 'ops_console');
});
