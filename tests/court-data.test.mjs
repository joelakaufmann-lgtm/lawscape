import test from 'node:test';
import assert from 'node:assert/strict';

import { BENCH_GREETINGS, CHIEF_JUSTICES, COURT_SECTIONS, COURT_PLAQUES, COURT_SEATING, US_BENCH } from '../js/data/court.js';
import { Actor } from '../js/entities/actor.js';
import { JUSTICE_SCHEDULE } from '../js/data/justice-schedule.js';
import { JUSTICE_AVATARS, DISTRICT_VISITORS } from '../js/data/mars-court.js';

test('the U.S. bench faces the gallery in seating order with the Chief in the center', () => {
  assert.deepEqual(US_BENCH.map(j => j.surname), [
    'Barrett', 'Gorsuch', 'Sotomayor', 'Thomas', 'Roberts', 'Alito', 'Kagan', 'Kavanaugh', 'Jackson',
  ]);
  assert.equal(US_BENCH[4].name, 'John G. Roberts, Jr.');
  const sitting = JUSTICE_SCHEDULE.filter(j => j.years.endsWith('–present'));
  assert.equal(sitting.length, US_BENCH.length);
  for (const { name, surname, role, since, look } of US_BENCH) {
    const entry = sitting.find(j => j.name.endsWith(' ' + surname));
    assert.ok(entry, name);
    assert.equal(role, entry.role || 'Associate Justice');
    assert.equal(since.slice(-4), entry.years.slice(0, 4));
    assert.equal(look.robotJustice, surname);
    assert.ok(BENCH_GREETINGS[surname]?.length <= 55, name + ' has a short greeting');
  }
});

test('the assembly previews use the same robots as the bench and District Court visitors', () => {
  for (const j of [...US_BENCH, ...DISTRICT_VISITORS]) {
    assert.deepEqual(JUSTICE_AVATARS.get(j.justiceId), j.look);
  }
  for (const [name, surname] of [['John Paul Stevens','Stevens'], ['Anthony Kennedy','Kennedy'], ['Stephen Breyer','Breyer']]) {
    const number = JUSTICE_SCHEDULE.findIndex(j => j.name === name) + 1;
    const id = 'scj-' + String(number).padStart(3,'0');
    assert.equal(JUSTICE_AVATARS.get(id)?.robotJustice, surname);
    assert.equal(DISTRICT_VISITORS.find(j => j.justiceId === id)?.fullName, name);
    assert.ok(!US_BENCH.some(j => j.justiceId === id));
  }
});

test('all robot avatars have distinct, self-contained standing and seated drawings', () => {
  for (const pose of ['sitting', null]) {
    const figures = new Set();
    for (const [name, look] of JUSTICE_AVATARS) {
      let depth = 0;
      const drawing = [];
      const context = new Proxy({}, {
        get: (_, key) => (...args) => {
          if (key === 'save') depth++;
          if (key === 'restore') assert.ok(--depth >= 0);
          for (const v of args.flat()) if (typeof v === 'number') assert.ok(Number.isFinite(v));
          drawing.push([key, ...args]);
        },
      });
      const actor = new Actor(0, 0, look);
      actor.activity = pose;
      actor.draw(context, 0, 0, 0);
      assert.equal(depth, 0, name);
      assert.ok(!drawing.some(([op]) => op === 'drawImage'), 'no external portrait needed');
      figures.add(JSON.stringify(drawing));
    }
    assert.equal(figures.size, JUSTICE_AVATARS.size);
  }
});

test('robot joints move only while walking and the speaker pulses independently', () => {
  for (const { look } of US_BENCH) {
    const actor = new Actor(0, 0, look);
    function pose(t) {
      const commands = [];
      const context = new Proxy({}, {
        get: (_, key) => (...args) => commands.push([key, ...args]),
      });
      actor.draw(context, 0, 0, t);
      return commands;
    }
    const idle = pose(0);
    actor.setPath([{ x: 1, y: 0 }]);
    assert.notDeepEqual(pose(.1), pose(.5));
    actor.waiting = true;
    assert.deepEqual(pose(.1), idle);
    actor.stop();
    actor.waiting = false;
    actor.speechLeft = 1;
    assert.notDeepEqual(pose(.1), pose(.2));
    actor.speechLeft = 0;
    assert.deepEqual(pose(.2), idle);
    actor.activity = 'sitting';
    assert.deepEqual(pose(.1), pose(.5));
  }
});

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
