import test from 'node:test';
import assert from 'node:assert/strict';

import { DEPOSITIONS, OBJECTIONS, OBJECTION_KEYS } from '../js/data/deposition.js';
import { startDeposition, currentQuestion, defendTurn, takeTurn, resolveObjection, depositionSummary, DEPOSITION_MODES, depositionRoles, DEPO_NPC_FOR_WHO, DEPOSITION_JURISDICTIONS, depositionRules, objectionKeys, flawKey, ruleNote } from '../js/deposition.js';
import { DEPOSITION_RULES } from '../js/data/deposition.js';
import { splitSpeech, speechMs, sceneFor, sceneDuration, tallyLine, rewardLine, introText, summaryText, SPEECH_MAX_CHARS } from '../js/deposition-scene.js';
import { PAL } from '../js/engine/palette.js';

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

test('the people at the table have looks the actor can draw, and the roles follow the mode', () => {
  const file = DEPOSITIONS.demo;
  for (const person of [file.counsel, file.defend.witness, file.take.witness]) {
    const look = person.look;
    assert.ok(look.suit && ['male', 'female', 'nonbinary'].includes(look.gender), person.name);
    assert.ok(look.skin >= 0 && look.skin < PAL.skin.length && look.hair >= 0 && look.hair < PAL.hair.length && look.eye >= 0 && look.eye < PAL.eyes.length, person.name);
  }
  const idle = depositionRoles(null);
  assert.equal(idle.witness.name, 'Dana Okafor'); assert.equal(idle.counsel.name, 'Avery Quill'); assert.equal(idle.counselWho, 'examiner');
  const take = depositionRoles(startDeposition('demo', 'take'));
  assert.equal(take.witness.name, 'Morgan Penrose'); assert.equal(take.counselWho, 'defender'); assert.equal(take.counsel.name, idle.counsel.name);
  assert.deepEqual(DEPO_NPC_FOR_WHO, { examiner: 'depo_counsel', defender: 'depo_counsel', witness: 'depo_witness', you: null, note: undefined });
});

test('speech is split into bubble-sized pieces and timed by length; notes are never spoken', () => {
  assert.deepEqual(splitSpeech('Short.'), ['Short.']);
  const long = 'A laminator failed on the ninth, I think, and then the part, and I suppose it was my call to wait, or partly. Then the replacement arrived on the eleventh and we ran the bindery through the night.';
  const pieces = splitSpeech(long);
  assert.ok(pieces.length >= 2 && pieces.every((piece) => piece.length <= SPEECH_MAX_CHARS), JSON.stringify(pieces));
  assert.equal(pieces.join(' '), long, 'nothing lost, nothing doubled');
  assert.ok(splitSpeech('x'.repeat(250)).every((piece) => piece.length <= SPEECH_MAX_CHARS), 'a word longer than a bubble is cut');
  assert.equal(speechMs(''), 1800); assert.equal(speechMs('x'.repeat(50)), 2600); assert.equal(speechMs('x'.repeat(400)), 5500);
  const out = defendTurn(startDeposition('demo', 'defend'), 'form');
  const lines = sceneFor(out.entries, { skip: 1 });
  assert.ok(lines.length >= 2 && lines.every((line) => line.who !== 'note'));
  assert.equal(lines[0].npc, null); assert.equal(lines[0].who, 'you'); assert.equal(lines[0].delayMs, 0);
  assert.equal(lines[1].delayMs, speechMs(lines[0].text));
  assert.ok(lines.some((line) => line.npc === 'depo_witness') && lines.some((line) => line.npc === 'depo_counsel'));
  assert.equal(sceneDuration(lines), lines.at(-1).delayMs + speechMs(lines.at(-1).text));
  assert.deepEqual(sceneFor([{ who: 'note', text: 'Missed.' }]), []);
});

test('the lines between turns say what a step was worth and how the run went', () => {
  assert.equal(rewardLine({ earned: 5, dmg: 0, paid: true }), '+5 gold.');
  assert.equal(rewardLine({ earned: 0, dmg: 1, paid: true }), '−1 Ethics.');
  assert.equal(rewardLine({ earned: 0, dmg: 0, paid: false }), 'Practice run: no gold, no Ethics.');
  assert.equal(rewardLine({ earned: 0, dmg: 0, paid: true }), 'Nothing gained, nothing lost.');
  const file = DEPOSITIONS.demo;
  assert.match(introText(file), /5 gold each/); assert.match(introText(file), /1 Ethics/); assert.match(introText(file), /first completed run/i);
  assert.match(introText(file, { defendDone: true }), /taking still pays/i);
  assert.match(introText(file, { defendDone: true, takeDone: true }), /practice/i);
  const session = { ...startDeposition('demo', 'defend'), paid: true, tally: { correct: 2, wrong: 1, missed: 0, clean: 3 } };
  assert.equal(tallyLine(session), '2 caught · 1 wrong · 0 missed · 3 let through');
  const summary = depositionSummary(session);
  assert.match(summaryText(session, summary, { gold: 10, ethics: 1 }), /earned 10 gold and cost 1 Ethics/);
  assert.match(summaryText({ ...session, paid: false }, summary), /practice run/i);
});

test('the table offers two sets of rules: federal, where “form” preserves a defect of form, and California, where the ground must be named', () => {
  assert.deepEqual(DEPOSITION_JURISDICTIONS, ['federal', 'california']);
  assert.throws(() => startDeposition('demo', 'defend', 'texas'), /Unknown deposition rules/);
  const fed = startDeposition('demo', 'defend'), cal = startDeposition('demo', 'defend', 'california');
  assert.equal(fed.jurisdiction, 'federal'); assert.equal(cal.jurisdiction, 'california');
  assert.deepEqual(objectionKeys(fed), ['form', 'speculation', 'mischaracterizes', 'privilege']);
  assert.deepEqual(objectionKeys(cal), ['compound', 'argumentative', 'speculation', 'mischaracterizes', 'privilege']);
  for (const id of DEPOSITION_JURISDICTIONS) {
    const rules = DEPOSITION_RULES[id];
    for (const key of rules.keys) assert.ok(OBJECTIONS[key], `${id}: ${key}`);
    for (const field of ['manner', 'form', 'instruct', 'preserved', 'scope', 'sources']) assert.ok(rules[field].length > 40, `${id}.${field}`);
  }
  assert.match(DEPOSITION_RULES.federal.manner, /30\(c\)\(2\)/); assert.match(DEPOSITION_RULES.federal.form, /32\(d\)\(3\)\(B\)/);
  assert.match(DEPOSITION_RULES.federal.preserved, /32\(d\)\(3\)\(A\)/); assert.match(DEPOSITION_RULES.federal.scope, /26\(b\)\(1\)/);
  assert.match(DEPOSITION_RULES.california.form, /2025\.460\(b\)/); assert.match(DEPOSITION_RULES.california.instruct, /2025\.460\(a\)/); assert.match(DEPOSITION_RULES.california.preserved, /2025\.460\(c\)/);
  // Every form-flawed question names its specific ground for California.
  const file = DEPOSITIONS.demo;
  for (const turn of file.defend.turns) if (turn.flaw === 'form') assert.ok(['compound', 'argumentative'].includes(turn.ground), turn.q);
  for (const topic of file.take.topics) for (const option of topic.options) if (option.flaw === 'form') assert.ok(['compound', 'argumentative'].includes(option.ground), option.text);
  assert.equal(flawKey(file.defend.turns[2], 'federal'), 'form'); assert.equal(flawKey(file.defend.turns[2], 'california'), 'compound');
  assert.equal(flawKey(file.defend.turns[5], 'california'), 'privilege'); assert.equal(flawKey({ flaw: null }, 'california'), null);
});

test('under California rules a compound question is caught by name, a bare form objection is not offered, and the notes quote § 2025.460', () => {
  const cal = { ...startDeposition('demo', 'defend', 'california'), turn: 2 };
  assert.throws(() => defendTurn(cal, 'form'), /Unknown objection/);
  const caught = defendTurn(cal, 'compound');
  assert.equal(caught.result, 'correct'); assert.match(caught.why, /2025\.460\(b\)/); assert.match(caught.why, /specific objection/);
  const wrong = defendTurn(cal, 'argumentative');
  assert.equal(wrong.result, 'wrong'); assert.match(wrong.why, /better ground was compound/); assert.match(wrong.why, /2025\.460\(b\)/);
  const missed = defendTurn({ ...cal, turn: 5 }, 'none');
  assert.equal(missed.result, 'missed'); assert.match(missed.why, /2025\.460\(a\)/);
  assert.match(missed.entries.find((entry) => entry.who === 'note').text, /^Missed: Objection — privilege\./);
  const hearsay = defendTurn({ ...cal, turn: 3 }, 'none');
  assert.equal(hearsay.result, 'clean'); assert.match(hearsay.why, /2025\.460\(c\)/);
  // Federal: the same turns quote Rules 30 and 32.
  const fed = startDeposition('demo', 'defend');
  assert.match(defendTurn({ ...fed, turn: 2 }, 'form').why, /32\(d\)\(3\)\(B\)/);
  assert.match(defendTurn({ ...fed, turn: 0 }, 'speculation').why, /30\(c\)\(2\)/);
  assert.match(defendTurn({ ...fed, turn: 3 }, 'none').why, /32\(d\)\(3\)\(A\)/);
  assert.match(defendTurn({ ...fed, turn: 5 }, 'privilege').why, /30\(c\)\(2\)/);
  // Taking: opposing counsel names the ground in California and says “form” federally.
  const takeCal = startDeposition('demo', 'take', 'california'), takeFed = startDeposition('demo', 'take');
  assert.equal(takeTurn(takeCal, 1).entries[1].text, 'Objection — argumentative.'); assert.equal(takeTurn(takeCal, 1).objection, 'argumentative');
  assert.equal(takeTurn(takeFed, 1).entries[1].text, 'Objection — form.'); assert.match(takeTurn(takeFed, 1).why, /32\(d\)\(3\)\(B\)/);
  assert.equal(ruleNote(depositionRules('federal'), null, { cite: 'nothing' }), '');
});
