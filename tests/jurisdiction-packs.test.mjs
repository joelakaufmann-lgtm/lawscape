import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { SCENARIOS } from '../js/data/ethics.js';
import { CALIFORNIA_SCENARIOS, NEW_YORK_SCENARIOS } from '../js/data/state-questions.js';
import { PRACTICE_PACKS } from '../js/data/practice-packs.js';
import { ALL_MAIL_SCENARIOS, practiceInbox } from '../js/data/mail.js';
import { freshState, state, load, save, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { STUDY_SHELVES, shelfForPack, caseRules, searchShelf } from '../js/data/collections.js';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
import { US_PACKS, US_SCENARIOS } from '../js/data/us-questions.js';

test('all 118 released questions retain their content and identifiers after relocation', () => {
  // Canonical digest captured from v0.5.0 before editing. Only source-directory moves are normalized,
  // and the per-question `explanation` (added later for the result screen) is excluded so the digest
  // still proves the released facts, choices and rules are untouched.
  const legacy = SCENARIOS.filter(s => ['lawscape', 'mpre-style', 'sqe-style'].includes(s.sourceType))
    .map(({ explanation, ...s }) => ({ ...s, ...(s.localSourceFile ? { localSourceFile: s.localSourceFile.split('/').at(-1) } : {}) }));
  assert.equal(legacy.length, 118);
  assert.equal(createHash('sha256').update(JSON.stringify(legacy)).digest('hex'),
    '2a252cc368ed033d6dab41b4eedc3f8f8386e72a038c82965787cee0950775c1');
});

test('California and New York remain isolated at every tier, with readable sources and explanations', async () => {
  assert.deepEqual(PRACTICE_PACKS.filter(p => !p.studyOnly).map(pack => [pack.id, pack.scored ?? pack.count]),
    [['mixed', 286], ['mpre', 69], ['ca', 20], ['il', 15], ['mn', 15], ['nv', 15], ['ny', 33],
      ['oh', 15], ['tx', 15], ['wa', 15], ['canada', 25], ['sqe', 28], ['juris', 21]]);
  for (const s of [...CALIFORNIA_SCENARIOS, ...NEW_YORK_SCENARIOS]) {
    assert.equal(s.gold, s.difficulty === 1 ? 35 : s.difficulty === 2 ? 45 : 60, `${s.id} pays by difficulty, not by option count`);
  }
  for (const [pack, jurisdiction] of [['ca', 'California'], ['ny', 'New York']]) {
    const reached = new Set();
    for (const casesDone of [0, 5, 12]) {
      const player = { ...freshState(), practicePack: pack, casesDone };
      const inbox = practiceInbox(player, SCENARIOS);
      assert.ok(inbox.unread.length);
      for (const item of inbox.unread) {
        reached.add(item.id);
        assert.equal(item.jurisdiction, jurisdiction);
        assert.ok(item.explanation.length > 40);
        assert.equal(item.sourceChecked, '2026-09-27');
        assert.match(item.sourceUrl, /^https:\/\/(www\.calbar\.ca\.gov|www\.nycourts\.gov)\//);
        assert.ok((await readFile(new URL('../' + item.localSourceFile, import.meta.url), 'utf8')).includes(item.subject));
      }
      const answered = inbox.unread[0].id;
      player.seen.push(answered);
      assert.ok(!practiceInbox(player, SCENARIOS).unread.some(item => item.id === answered));
      player.practicePack = 'mixed';
      player.mpreIntro = false;
      assert.ok(!practiceInbox(player, SCENARIOS).unread.some(item => item.id === answered), 'pack switching must not resurrect answered questions');
    }
    assert.equal(reached.size, pack === 'ca' ? 20 : 33);
  }
});

test('new pack selection and answer history survive existing save migration and reload', () => {
  const entries = new Map();
  globalThis.localStorage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key) };
  try {
    for (const pack of PRACTICE_PACKS.filter(p => p.state).map(p => p.id)) {
      entries.set('lawscape_save_v2', JSON.stringify({ ...freshState(), schemaVersion: 4,
        practicePack: pack, seen: ['trust_advance', 'ca_01_sunset_settlement', 'ny_short_bodega_settlement_offer'], gold: 432, ethics: 65 }));
      assert.equal(load(), true);
      assert.equal(state.practicePack, pack); assert.equal(state.gold, 432); assert.equal(state.ethics, 65);
      assert.equal(state.seen.length, 3); save(); assert.equal(load(), true);
      assert.equal(state.practicePack, pack); assert.equal(state.seen.length, 3);
    }
  } finally { delete globalThis.localStorage; }
});

const inbox = p => practiceInbox(p, ALL_MAIL_SCENARIOS);
const act = (player, action) => applyAction(player, action, { now: 1000, rng: () => 0 });
const assign = (player, id) => act(player, { type: 'set_practice_pack', id });
const answer = (player, q, grade = 'correct') => act(player, {
  type: 'answer_scenario', scenarioId: q.id, choiceIndex: q.choices.findIndex(c => c.grade === grade),
});

test('three Mixed MPRE emails, including mistakes and a reload, then mixed with shared history', () => {
  let player = freshState();
  const first = inbox(player);
  assert.equal(first.levelLabel, 'Mixed MPRE');
  assert.equal(first.unread.length, 3);
  assert.ok(first.unread.every(q => q.sourceType === 'mpre-style'));
  assert.throws(() => answer(player, US_SCENARIOS[0]), /not open/);
  answer(player, first.unread[1], 'wrong');
  player = normalizeSave(JSON.parse(JSON.stringify(player)));
  assert.equal(inbox(player).unread.length, 2);
  for (const q of inbox(player).unread) answer(player, q);
  assert.equal(player.packCorrect.mpre, 2);
  assert.equal(player.practicePack, 'mixed');
  assert.ok(new Set(inbox(player).unread.map(q => q.sourceType)).size >= 8);
  for (let i = 0; i < 2; i++) answer(player, inbox(player).unread[0]);
  assert.equal(inbox(player).difficulty, 2);
  assert.ok(inbox(player).unread.some(q => q.sourceType === 'mpre-style'));
  assert.ok(inbox(player).unread.every(q => !player.seen.includes(q.id)));
});

test('opening the top mixed email rotates packs and reaches every case before a repeat', () => {
  const player = freshState();
  const sources = new Set();
  const scored = PRACTICE_PACKS.filter(p => p.sourceType && !p.studyOnly);
  for (let i = 0; i < ALL_MAIL_SCENARIOS.length; i++) {
    const { unread } = inbox(player);
    const next = unread[0];
    assert.ok(next && !player.seen.includes(next.id));
    if (i >= 3 && i < 3 + scored.length) sources.add(next.sourceType);
    answer(player, next);
  }
  assert.equal(sources.size, scored.length);
  assert.equal(player.seen.length, 286);
  assert.equal(inbox(player).unread.length, 0);
});

test('an explicit assignment overrides the introduction and survives returning to Mixed', () => {
  const p = freshState();
  const opening = inbox(p).unread[0];
  assign(p, 'tx');
  assert.equal(p.gold, 0);
  assert.throws(() => answer(p, opening), /not open/);
  const first = inbox(p).unread[0];
  answer(p, first);
  assign(p, 'mixed');
  const resumed = normalizeSave(p);
  assert.ok(inbox(resumed).unread.some(q => q.jurisdiction === 'Texas'));
  assert.ok(!inbox(resumed).unread.some(q => q.id === first.id));
  assert.equal(inbox(normalizeSave({ practicePack: 'mixed' })).intro, undefined);
  assert.equal(normalizeSave({ practicePack: 'unknown' }).practicePack, 'mixed');
});

test('all new packs play through all levels with local citations, source records and grading isolation', async () => {
  const sources = JSON.parse(await readFile(new URL('../content/references/us/sources.json', import.meta.url)));
  for (const { id, label } of US_PACKS) {
    const p = freshState();
    assign(p, id);
    const shelf = STUDY_SHELVES.find(s => s.id === shelfForPack(id));
    assert.equal(shelf.code, id);
    assert.equal(shelf.rules.length, sources[id].count);
    const questions = US_SCENARIOS.filter(q => q.jurisdiction === label);
    const book = await readFile(new URL('../' + questions[0].localSourceFile, import.meta.url), 'utf8');
    assert.deepEqual([1,2,3].map(d => questions.filter(q => q.difficulty === d).length), [5,7,3]);
    assert.throws(() => answer(p, US_SCENARIOS.find(q => q.jurisdiction !== label)), /not open/);
    for (let i = 0; i < 15; i++) {
      const q = inbox(p).unread[0];
      assert.equal(q.jurisdiction, label);
      assert.equal(q.gold, [0,35,45,60][q.difficulty]);
      assert.equal(new Set(q.choices.map(c => c.text)).size, 3);
      assert.ok(book.includes(q.subject) && book.includes(q.explanation));
      const rule = shelf.rules.find(r => r.number === q.ruleNumber);
      assert.ok(rule?.text && q.rule.includes(rule.title));
      assert.equal(rule.url, q.sourceUrl);
      assert.equal(answer(p, q).result.correct, true);
    }
    assert.equal(p.packCorrect[id], 15);
    assert.equal(inbox(p).unread.length, 0);
    assert.ok(p.gold > 0);
    const late = { ...freshState(), casesDone: 12 };
    assign(late, id);
    for (let i = 0; i < 15; i++) answer(late, inbox(late).unread[0]);
    assert.equal(late.seen.length, 15);
  }
});

test('all eight scored states link answers to their own rules and support subsection searches', () => {
  for (const q of [...CALIFORNIA_SCENARIOS, ...NEW_YORK_SCENARIOS, ...US_SCENARIOS]) {
    const refs = caseRules(q);
    assert.ok(refs.length, q.id);
    for (const { shelf, rule } of refs) {
      assert.equal(shelf.code, q.id.split('_')[0]);
      assert.ok(q.rule.includes(rule.number));
      assert.ok(rule.text);
    }
  }
  const wa = STUDY_SHELVES.find(s => s.code === 'wa');
  assert.deepEqual(searchShelf(wa, 'Wash. RPC 1.15A(h)(5)').map(r => r.number), ['1.15A']);
  assert.deepEqual(searchShelf(wa, 'Rule 1.15A (h)').map(r => r.number), ['1.15A']);
  assert.ok(searchShelf(wa, 'confidentiality').length > 0);
  assert.equal(caseRules(SCENARIOS.find(q => q.sourceType === 'mpre-style')).length, 0);
});

test('the library distinguishes local rules, exercise summaries and source-only gaps', () => {
  for (const p of ETHICS_ATLAS.places) assert.equal(new URL(p.publisher).protocol, 'https:');
  for (const pack of PRACTICE_PACKS.filter(p => p.state && p.count > 3)) {
    assert.equal(STUDY_SHELVES.find(s => s.id === shelfForPack(pack.id))?.code, pack.id);
  }
  assert.equal(STUDY_SHELVES.find(s => s.id === 'mpre').rules.length, 69);
  assert.equal(STUDY_SHELVES.find(s => s.id === 'canada-practice').rules.length, 8);
  assert.ok(STUDY_SHELVES.find(s => s.code === 'tx').rules.find(r => r.number === '3.01').text);
  assert.ok(!STUDY_SHELVES.some(s => s.code === 'dc'));
  assert.ok(PRACTICE_PACKS.some(p => p.id === 'dc' && p.studyOnly));
  assert.ok(ETHICS_ATLAS.places.find(p => p.code === 'ky').unconfirmed);
});
