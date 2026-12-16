import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave, MISSED_LIMIT, state, load, save, reset, readLocalSeed } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { answerScenario, resetSeen } from '../js/economy.js';
import { ALL_MAIL_SCENARIOS, practiceInbox } from '../js/data/mail.js';
import { STUDY_CASES } from '../js/data/study-cases.js';
import { freshDoc, loadDoc, applyAccountAction, createMemoryLedger, presenceOf, boardRowOf, meOf } from '../server/account-logic.mjs';

const start = () => ({ ...freshState(), practicePack: 'juris', mpreIntro: false });
const [first, second, third] = practiceInbox(start(), ALL_MAIL_SCENARIOS).unread;
const choice = (q, correct) => q.choices.findIndex(c => (c.grade === 'correct') === correct);

test('scored replies update one note per question independently of the review queue', () => {
  const player = start();
  answerScenario(player, first.id, choice(first, false), { now: 100 });
  answerScenario(player, second.id, choice(second, true), { now: 200 });
  assert.deepEqual(player.noteIds, [first.id, second.id]);
  assert.deepEqual(player.noteProgress[second.id], { at: 200, firstAt: 200, attempts: 1, misses: 0 });
  assert.deepEqual(player.missed.map(m => m.id), [first.id]);

  player.zone = 'law_library';
  applyAction(player, { type: 'review_miss', id: first.id }, { now: 250 });
  assert.equal(player.missed[0].reviewed, true);
  assert.deepEqual(player.noteProgress[first.id], { at: 100, firstAt: 100, attempts: 1, misses: 1 });
  player.zone = 'office';
  resetSeen(player);
  answerScenario(player, first.id, choice(first, false), { now: 300 });
  assert.deepEqual(player.noteIds, [second.id, first.id]);
  assert.deepEqual(player.noteProgress[first.id], { at: 300, firstAt: 100, attempts: 2, misses: 2 });
  resetSeen(player);
  const restored = normalizeSave(JSON.parse(JSON.stringify(player)));
  assert.deepEqual(restored.noteIds, [second.id, first.id]);
  answerScenario(restored, first.id, choice(first, true), { now: 400 });
  assert.deepEqual(restored.missed, []);
  assert.deepEqual(restored.noteIds, [second.id, first.id]);
  assert.deepEqual(restored.noteProgress[first.id], { at: 400, firstAt: 100, attempts: 3, misses: 2 });
});

test('solo saves recover known graded history, survive reload and stay out of account seeds', () => {
  const old = start();
  delete old.noteProgress;
  old.noteIds = [first.id];
  old.missed = [{ id: second.id, choiceIndex: choice(second, false), at: 50 }];
  old.seen = [first.id, third.id, STUDY_CASES[0].id, 'unknown'];
  const items = new Map([['lawscape_save_v2', JSON.stringify(old)]]);
  globalThis.localStorage = { getItem: key => items.get(key), setItem: (key, value) => items.set(key, value), removeItem: key => items.delete(key) };
  try {
    assert.ok(load());
    assert.deepEqual(state.noteIds, [third.id, second.id, first.id]);
    assert.deepEqual(state.noteProgress[first.id], { at: 0, firstAt: 0, attempts: 2, misses: 1 });
    assert.deepEqual(state.noteProgress[third.id], { at: 0, firstAt: 0, attempts: 1, misses: 0 });
    assert.deepEqual(state.noteProgress[second.id], { at: 50, firstAt: 0, attempts: 1, misses: 1 });
    answerScenario(state, second.id, choice(second, true), { now: 90 });
    assert.ok(save());
    assert.ok(load());
    assert.deepEqual(state.noteIds, [third.id, first.id, second.id]);
    assert.deepEqual(state.noteProgress[second.id], { at: 90, firstAt: 0, attempts: 2, misses: 1 });
    assert.doesNotMatch(JSON.stringify(readLocalSeed()), /noteIds|noteProgress|missed/);
    reset();
    assert.deepEqual(state.noteIds, []);
    assert.deepEqual(state.noteProgress, {});
    assert.equal(load(), false);
  } finally { delete globalThis.localStorage; }
});

test('note records discard ungraded, unknown and orphaned data and repair invalid counters', () => {
  const player = normalizeSave({
    noteIds: [first.id, second.id, STUDY_CASES[0].id, 'unknown', null, first.id],
    noteProgress: {
      [first.id]: { attempts: 2, misses: 1, at: Number.MAX_SAFE_INTEGER, text: 'not a note' },
      [second.id]: { attempts: -1, misses: 9, at: 'bad' },
      [third.id]: { attempts: 3, misses: 0, at: 12 },
    },
  });
  assert.deepEqual(player.noteIds, [second.id, first.id]);
  assert.deepEqual(player.noteProgress, {
    [first.id]: { attempts: 2, misses: 1, at: 0, firstAt: 0 },
    [second.id]: { attempts: 1, misses: 0, at: 0, firstAt: 0 },
  });
  assert.deepEqual(normalizeSave(player).noteProgress, player.noteProgress);
});

test('only accepted answers change notes and the oldest progress leaves with its ID', () => {
  const player = start();
  assert.throws(() => answerScenario(player, first.id, -1), /listed replies/);
  assert.throws(() => answerScenario(player, STUDY_CASES[0].id, 0), /not open/);
  assert.deepEqual(player.noteProgress, {});
  player.noteIds = Array.from({ length: MISSED_LIMIT }, (_, i) => 'prior-' + i);
  player.noteProgress = Object.fromEntries(player.noteIds.map(id => [id, { attempts: 1, misses: 0, at: 1 }]));
  answerScenario(player, first.id, choice(first, true));
  assert.throws(() => answerScenario(player, first.id, choice(first, true)), /not open/);
  assert.equal(player.noteIds.length, MISSED_LIMIT);
  assert.equal(player.noteIds.at(-1), first.id);
  assert.equal(Object.keys(player.noteProgress).length, MISSED_LIMIT);
  assert.equal(player.noteProgress['prior-0'], undefined);
  assert.deepEqual(player.noteProgress[first.id], { at: 0, firstAt: 0, attempts: 1, misses: 0 });
});

test('the account records a retried request once and keeps the notebook private', () => {
  const doc = freshDoc('a@example.com', 1);
  const ledger = createMemoryLedger();
  const act = (seq, action, now) => applyAccountAction(doc, { clientId: 'browser', seq, action }, now, Math.random, undefined, ledger);
  act(1, { type: 'create_character', name: 'Alex' }, 1);
  const [q] = practiceInbox(doc.character, ALL_MAIL_SCENARIOS).unread;
  const action = { type: 'answer_scenario', scenarioId: q.id, choiceIndex: choice(q, true) };
  assert.ok(act(2, action, 100).body.ok);
  assert.equal(act(2, action, 200).changed, false);
  const restored = loadDoc(JSON.parse(JSON.stringify(doc)), doc.email, 300);
  assert.deepEqual(restored.character.noteIds, [q.id]);
  assert.deepEqual(restored.character.noteProgress[q.id], { at: 100, firstAt: 100, attempts: 1, misses: 0 });
  const publicData = JSON.stringify([presenceOf(restored), boardRowOf(restored), meOf(restored, doc.email)]);
  assert.doesNotMatch(publicData, /noteIds|noteProgress/);
  assert.ok(!publicData.includes(q.id));
});
