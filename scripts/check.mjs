#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';

const projectRoot = path.resolve(import.meta.dirname, '..');
const indexPath = path.join(projectRoot, 'game.html');
const indexHtml = await readFile(indexPath, 'utf8');
const bundlePath = path.join(projectRoot, 'js/lawscape.bundle.js');
const bundle = await readFile(bundlePath, 'utf8');

const failures = [];
const requiredIds = [
  'world', 'title-screen', 'btn-new', 'creator', 'btn-start', 'hud',
  'wake-film', 'skip-ride', 'name-source', 'station-tools',
  'btn-mail', 'btn-record', 'btn-travel', 'btn-help', 'email', 'panel',
  'dialogue', 'gameover', 'work-status', 'email-hint', 'email-pack', 'email-hr-open',
  'stat-billable',
  'apprenticeship', 'desk-body', 'desk-close', 'btn-journal', 'roll-name', 'email-writing',
  'c-appearance', 'c-gender', 'c-name', 'btn-creator-random', 'room-action',
  'email-inbox', 'email-inbox-open', 'email-writing-body', 'email-back',
  'room-tools', 'room-service', 'room-board', 'room-arcade', 'movement-status',
  'btn-online', 'online-note', 'online-status', 'room-roster', 'creator-online-note',
];

for (const id of requiredIds) {
  const occurrences = (indexHtml.match(new RegExp(`id=["']${id}["']`, 'g')) || []).length;
  if (occurrences !== 1) failures.push(`Expected one #${id}; found ${occurrences}.`);
}

if (!indexHtml.includes('<script defer src="js/lawscape.bundle.js"></script>')) {
  failures.push('game.html does not load the file-friendly browser bundle.');
}
if (indexHtml.includes('type="module"')) {
  failures.push('game.html still requires ES modules and will not open directly from disk.');
}

for (const relativePath of [
  'css/style.css',
  'js/lawscape.bundle.js',
  'assets/og-lawscape.png',
  'assets/mars/mars-mission.mp3', 'assets/mars/tudor-arrival.mp4', 'assets/mars/tudor-arrival.vtt',
]) {
  try {
    const content = await readFile(path.join(projectRoot, relativePath));
    // Chrome blocks a separate local caption file when game.html is opened from disk.
    if (relativePath.endsWith('.vtt') && !indexHtml.includes('data:text/vtt;charset=utf-8,' + encodeURIComponent(content.toString()))) {
      failures.push('The embedded opening captions must match ' + relativePath);
    }
  } catch {
    failures.push(`Missing referenced asset: ${relativePath}`);
  }
}

try {
  new vm.Script(bundle, { filename: 'js/lawscape.bundle.js' });
} catch (error) {
  failures.push(`Bundle syntax error: ${error.message}`);
}

const bundleCheck = spawnSync(
  process.execPath,
  ['scripts/build.mjs', '--check'],
  { cwd: projectRoot, encoding: 'utf8' },
);
if (bundleCheck.status !== 0) {
  failures.push((bundleCheck.stderr || bundleCheck.stdout).trim());
}

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

console.log('Static browser checks passed.');
