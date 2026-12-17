#!/usr/bin/env node
// Offline refresh only. The published game never needs a plugin or a second checkout.
// node scripts/import-rehearsal.mjs [--plugin PLUGIN_ROOT] [--source CHECKOUT] [--check]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';

const name = 'ask-supreme-court';
const version = '0.3.1';
const root = join(import.meta.dirname, '..');
const target = join(root, 'assets/mars/rehearsal');
const { values } = parseArgs({ options: {
  plugin: { type: 'string' }, source: { type: 'string' }, check: { type: 'boolean' },
} });
const home = process.env.CODEX_HOME || join(homedir(), '.codex');
const plugin = values.plugin || join(home, 'plugins/cache/personal', name, version);
const source = values.source || join(root, '..', name);
for (const dir of [plugin, source]) {
  const manifest = JSON.parse(readFileSync(join(dir, '.codex-plugin/plugin.json')));
  assert.equal(manifest.name, name);
  assert.equal(manifest.version, version);
}

// Read the session engine and blind packets straight from the installed skill.
// Keep each case separate so the game can open briefs without loading a replay.
const skill = join(plugin, 'skills', name);
const reference = key => gunzipSync(readFileSync(join(skill, 'references', key + '.json.gz'))).toString();
const files = new Map();
function packet(path, key, variable) {
  const json = reference(key);
  assert.ok(!json.includes('<'), key);
  files.set(path, Buffer.from(`window.${variable}=${json};\n`));
  return JSON.parse(json);
}
for (const script of ['exchange.js', 'hearing.js']) {
  files.set(script, readFileSync(join(skill, 'scripts', script)));
}
const cases = packet('cases.js', 'rehearsal-packets', 'CASES');
const events = JSON.parse(reference('arguments/2026'));
for (const { docket, date, scheduled } of cases) {
  assert.match(docket, /^\d{2}-\d+$/);
  const brief = packet(`briefs/${docket}.js`, 'rehearsal/' + docket, 'BRIEF_PACKET');
  assert.ok(brief.docket === docket && brief.date === date && brief.scheduled === scheduled, docket);
  if (scheduled) continue;

  // The caption tracks and reviewed MP3 excerpts ship in the matching browser release.
  const path = `recordings/${docket}.js`;
  const raw = readFileSync(join(source, 'release', path), 'utf8');
  assert.ok(raw.startsWith('window.RECORDING=') && raw.endsWith(';\n') && !raw.includes('<'), path);
  const replay = JSON.parse(raw.slice('window.RECORDING='.length, -2));
  const event = events.find(e => e.docket === docket && e.date === date);
  assert.ok(event && replay.id === event.id && replay.sha256 === event.sha256 &&
    replay.audio_sha256 === event.audio_sha256 && replay.turns.length === event.turns.length, path);
  files.set(path, Buffer.from(raw));
  for (const { n, clip } of replay.turns) {
    if (!clip) continue;
    assert.ok(Number.isInteger(n) && clip.file === `${docket}-${n}.mp3`, path);
    const file = 'recordings/' + clip.file;
    const bytes = readFileSync(join(source, 'release', file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), clip.sha256, file);
    files.set(file, bytes);
  }
}

// Verify the exact reviewed version, including executable scripts, before writing anything.
const hash = createHash('sha256');
for (const [path, bytes] of files) hash.update(path + '\0' + bytes.length + '\0').update(bytes);
assert.equal(hash.digest('hex'), '980f6724fae5982065bad253d3c16ed2df49c48f9f3e04487abbc4f9bc25ddbc');
for (const [path, bytes] of files) {
  const file = join(target, path);
  if (values.check) assert.ok(readFileSync(file).equals(bytes), 'Stale rehearsal asset ' + path);
  else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
}
console.log(`${values.check ? 'Verified' : 'Imported'} ${files.size} Ask Supreme Court ${version} assets.`);
