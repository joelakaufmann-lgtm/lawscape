import test from 'node:test';
import assert from 'node:assert/strict';

import { DEPOSITIONS, OBJECTIONS, OBJECTION_KEYS } from '../js/data/deposition.js';
import { startDeposition, currentQuestion, defendTurn, takeTurn, resolveObjection, depositionSummary, DEPOSITION_MODES } from '../js/deposition.js';

test('the demo file is complete: every question has an answer and every flaw names a known objection', () => {
  const file = DEPOSITIONS.demo;
  assert.ok(file.file.length >= 4 && file.summary.length > 40);
  assert.ok(file.defend.turns.length >= 6 && file.take.topics.length >= 4);
  for (const turn of file.defend.turns) {
    assert.ok(turn.q && turn.answer && turn.why, turn.q);
    if (turn.flaw) { assert.ok(OBJECTION_KEYS.includes(turn.flaw), turn.flaw); assert.ok(turn.rephrase && turn.rephrasedAnswer, `rephrase for ${turn.q}`); }
  }
  for (const topic of file.take.topics) {
    assert.ok(topic.options.some((option) => !option.flaw), `${topic.topic} needs a clean question`);
    for (const option of topic.options) {
      if (option.flaw) { assert.ok(OBJECTION_KEYS.includes(option.flaw)); assert.ok(option.why); }
      if (option.flaw !== 'privilege') assert.ok(option.answer, option.text);
    }
  }
  assert.deepEqual(DEPOSITION_MODES, ['defend', 'take']);
  for (const key of OBJECTION_KEYS) assert.ok(OBJECTIONS[key].label && OBJECTIONS[key].note);
});

test('defending: right objections are credited, wrong and missed ones are explained, and the session ends', () => {
  let session = startDeposition('demo', 'defend');
  assert.equal(session.transcript[0].who, 'note');
  const turns = DEPOSITIONS.demo.defend.turns;
  let correct = 0, missed = 0, wrong = 0, clean = 0;
  turns.forEach((turn, i) => {
    assert.equal(currentQuestion(session).q, turn.q);
    const choice = i % 3 === 0 ? 'none' : i % 3 === 1 ? (turn.flaw || 'form') : 'speculation';
    const out = defendTurn(session, choice);
    session = out.session;
    if (choice === 'none') { if (turn.flaw) missed += 1; else clean += 1; assert.equal(out.result, turn.flaw ? 'missed' : 'clean'); }
    else if (choice === turn.flaw) { correct += 1; assert.equal(out.result, 'correct'); assert.ok(out.entries.some((e) => e.who === 'witness' && e.text === turn.rephrasedAnswer)); }
    else { wrong += 1; assert.equal(out.result, 'wrong'); assert.ok(out.entries.at(-1).text.includes(turn.why)); }
  });
  assert.equal(session.done, true);
  assert.deepEqual(session.tally, { correct, wrong, missed, clean });
  assert.equal(currentQuestion(session), null);
  assert.throws(() => defendTurn(session, 'none'), /over|No question/);
  const summary = depositionSummary(session);
  assert.equal(summary.lines.length, 3); assert.ok(summary.verdict);
});

test('defending: privilege is the only objection that stops the answer', () => {
  let session = startDeposition('demo', 'defend');
  const privilegeIndex = DEPOSITIONS.demo.defend.turns.findIndex((turn) => turn.flaw === 'privilege');
  for (let i = 0; i < privilegeIndex; i++) session = defendTurn(session, 'none').session;
  const out = defendTurn(session, 'privilege');
  assert.equal(out.result, 'correct');
  assert.ok(out.entries.some((e) => e.who === 'you' && /instruct the witness not to answer/.test(e.text)));
  assert.throws(() => defendTurn(session, 'hearsay'), /Unknown objection/);
});

test('taking: clean questions advance, flawed ones draw an objection that can be withdrawn or pressed', () => {
  let session = startDeposition('demo', 'take');
  const topics = DEPOSITIONS.demo.take.topics;
  // Topic 1: pick a flawed question, withdraw, then the clean one.
  const first = currentQuestion(session);
  assert.equal(first.topic, topics[0].topic); assert.equal(first.options.length, 3);
  const flawed = first.options.find((option) => option.flaw && option.flaw !== 'privilege');
  let out = takeTurn(session, flawed.index);
  session = out.session;
  assert.equal(out.objection, flawed.flaw); assert.ok(session.pending);
  assert.throws(() => takeTurn(session, 0), /objection first/);
  session = resolveObjection(session, 'withdraw').session;
  assert.equal(session.pending, null); assert.equal(currentQuestion(session).options.length, 2);
  const clean = currentQuestion(session).options.find((option) => !option.flaw);
  session = takeTurn(session, clean.index).session;
  assert.equal(session.turn, 1); assert.deepEqual(session.used, []);
  // Topic 2: press on through an objection; the witness answers subject to it.
  const second = currentQuestion(session);
  const pressable = second.options.find((option) => option.flaw && option.flaw !== 'privilege');
  session = takeTurn(session, pressable.index).session;
  out = resolveObjection(session, 'proceed'); session = out.session;
  assert.ok(out.entries.some((e) => e.who === 'witness' && e.text === pressable.answer));
  assert.equal(session.turn, 2);
  // Privilege: insisting gets nothing.
  const privTopic = topics.findIndex((topic) => topic.options.some((option) => option.flaw === 'privilege'));
  while (session.turn < privTopic) session = takeTurn(session, currentQuestion(session).options.find((option) => !option.flaw).index).session;
  const priv = currentQuestion(session).options.find((option) => option.flaw === 'privilege');
  session = takeTurn(session, priv.index).session;
  out = resolveObjection(session, 'proceed'); session = out.session;
  assert.ok(out.entries.every((e) => e.who !== 'witness')); assert.equal(session.tally.refused, 1);
  while (!session.done) session = takeTurn(session, currentQuestion(session).options.find((option) => !option.flaw).index).session;
  assert.equal(session.tally.clean, topics.length - 2);
  assert.equal(session.tally.drawn, 3); assert.equal(session.tally.withdrawn, 1); assert.equal(session.tally.pressed, 1);
  const summary = depositionSummary(session);
  assert.equal(summary.lines.length, 2); assert.ok(summary.verdict);
});

test('bad input is refused', () => {
  assert.throws(() => startDeposition('nope'), /Unknown deposition file/);
  assert.throws(() => startDeposition('demo', 'argue'), /Unknown deposition mode/);
  const session = startDeposition('demo', 'take');
  assert.throws(() => takeTurn(session, 9), /not available/);
  assert.throws(() => resolveObjection(session, 'withdraw'), /No objection/);
  assert.throws(() => defendTurn(session, 'none'), /No question/);
});
