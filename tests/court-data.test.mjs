import test from 'node:test';
import assert from 'node:assert/strict';

import { CHIEF_JUSTICES, COURT_SECTIONS, COURT_PLAQUES, COURT_SEATING } from '../js/data/court.js';

test('sixteen former Chief Justices, in order, each with a note', () => {
  assert.equal(CHIEF_JUSTICES.length, 16);
  assert.equal(CHIEF_JUSTICES[0].name, 'John Jay');
  assert.equal(CHIEF_JUSTICES.at(-1).name, 'William H. Rehnquist');
  assert.equal(new Set(CHIEF_JUSTICES.map((chief) => chief.name)).size, 16);
  assert.equal(new Set(CHIEF_JUSTICES.map((chief) => chief.short)).size, 16, 'nameplates are distinct');
  const starts = CHIEF_JUSTICES.map((chief) => Number(chief.years.slice(0, 4)));
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] >= starts[i - 1], `${CHIEF_JUSTICES[i].name} follows ${CHIEF_JUSTICES[i - 1].name}`);
  for (const chief of CHIEF_JUSTICES) { assert.ok(chief.note.length > 30, chief.name); assert.ok(chief.short.length <= 9, `${chief.short} fits a brass plate`); }
});

test('every seating section A–H and the extras explain themselves', () => {
  for (const letter of 'ABCDEFGH') {
    const section = COURT_SECTIONS[letter];
    assert.ok(section, letter); assert.equal(section.letter, letter);
    assert.ok(section.title && section.text.length && section.text.every((para) => para.length > 20));
  }
  for (const key of ['columns', 'drapes']) assert.ok(COURT_SECTIONS[key]?.text.length, key);
  assert.ok(!COURT_SECTIONS.witness && !COURT_PLAQUES.doors);
  assert.match(COURT_PLAQUES.building.text[0], /2026.*Supreme Court of Mars.*United States/);
  for (const key of ['contemplation', 'authority', 'building', 'lines']) assert.ok(COURT_PLAQUES[key].title && COURT_PLAQUES[key].text.length, key);
  assert.equal(COURT_SEATING.length, 8);
  assert.ok(COURT_SEATING.every((line, i) => line.startsWith(`${'ABCDEFGH'[i]}.`)));
});
