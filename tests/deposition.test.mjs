import test from 'node:test';
import assert from 'node:assert/strict';

import { DEPOSITIONS, OBJECTIONS, OBJECTION_KEYS } from '../js/data/deposition.js';
import { startDeposition, currentQuestion, defendTurn, takeTurn, resolveObjection, depositionSummary, DEPOSITION_MODES, depositionRoles, DEPO_NPC_FOR_WHO, DEPOSITION_JURISDICTIONS, depositionRules, objectionKeys, flawKey, ruleNote, effectiveFlaw, questionEntries, openingEntries, exhibitsMarked, depositionFiles, DEPOSITION_FILE_IDS, REPORTER_LINES } from '../js/deposition.js';
import { DEPOSITION_RULES } from '../js/data/deposition.js';
import { splitSpeech, speechMs, sceneFor, sceneDuration, tallyLine, rewardLine, introText, summaryText, SPEECH_MAX_CHARS } from '../js/deposition-scene.js';
import { PAL } from '../js/engine/palette.js';
import { actorDepth } from '../js/engine/renderer.js';
import { ZONES } from '../js/world/zones.js';
import { PROPS } from '../js/world/props.js';
import { chooseVoice, rankVoice, sentences, spokenForm, deliveryFor } from '../js/audio/voice.js';
import { clockLabel } from '../js/deposition-scene.js';
import { buildDepositionLedger, ledgerSummary, ledgerRuns, describeEntry } from '../js/deposition-ledger.js';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { callReview } from '../js/ui/table.js';

test('waiting for the first question costs no time and repeated ready signals never extend a turn', () => {
  for (const mode of ['defend','take']) {
    const p=freshState();
    p.zone='conference_room';
    applyAction(p,{type:'deposition_start',mode},{now:1000});
    assert.equal(p.deposition.deadline,0);
    const stage=(op,now)=>applyAction(p,{type:'deposition_stage',op},{now});
    stage('ready',60000);
    stage('ready',61500);
    assert.equal(p.deposition.deadline,mode==='defend'?80000:0);
    stage('pause',65250);
    stage('resume',90000);
    assert.equal(p.deposition.deadline,mode==='defend'?104750:0);
    assert.equal(p.depositionLedger.length,0);
  }
});

test('the Penrose review identifies the unsupported premise under both sets of rules', () => {
  for(const [jurisdiction,call] of [['federal','Form'],['california','Argumentative']]){
    const s=startDeposition('demo','defend',jurisdiction);
    s.turn=DEPOSITIONS.demo.defend.turns.findIndex(turn=>turn.q.includes('always delivers late'));
    const question=currentQuestion(s);
    const review=Object.fromEntries(callReview({call:'none',key:flawKey(question,jurisdiction,s)},question,s));
    assert.equal(review['Your call'],'No objection');
    assert.equal(review['Correct call'],call);
    assert.match(review.Why,/always/i);
    assert.match(review.Why,/only this order/i);
    assert.ok(review.Why.includes(question.rephrase));
  }
});

test('every file is complete: answers on every question, known objections, real exhibits, a clean option per topic', () => {
  assert.ok(DEPOSITION_FILE_IDS.includes('demo'));
  for (const file of Object.values(DEPOSITIONS)) {
    const ids = file.exhibits.map((exhibit) => exhibit.id);
    assert.ok(file.exhibits.length >= 2 && file.summary.length > 40 && file.caption && file.court, file.id);
    for (const exhibit of file.exhibits) assert.ok(exhibit.id && /^Exhibit \d+$/.test(exhibit.tag) && exhibit.name && exhibit.desc, `${file.id} ${exhibit.id}`);
    assert.ok(file.defend.turns.length >= 6 && file.take.topics.length >= 4, file.id);
    for (const turn of file.defend.turns) {
      assert.ok(turn.q && turn.answer && turn.why, turn.q);
      if (turn.flaw) assert.ok(OBJECTION_KEYS.includes(turn.flaw), turn.flaw);
      if (turn.flaw || turn.needs) assert.ok(turn.rephrase && turn.rephrasedAnswer, `rephrase for ${turn.q}`);
      if (turn.flaw === 'form') assert.ok(['compound', 'argumentative', 'vague'].includes(turn.ground), turn.q);
      for (const id of [turn.marks, turn.needs].filter(Boolean)) assert.ok(ids.includes(id), `${file.id}: ${id}`);
    }
    for (const topic of file.take.topics) {
      assert.ok(topic.options.some((option) => !option.flaw && !option.needs), `${file.id} ${topic.topic} needs a clean question`);
      for (const option of topic.options) {
        if (option.flaw) assert.ok(OBJECTION_KEYS.includes(option.flaw));
        if (option.flaw || option.needs) assert.ok(option.why, option.text);
        if (option.flaw === 'form') assert.ok(['compound', 'argumentative', 'vague'].includes(option.ground), option.text);
        if (option.flaw !== 'privilege') assert.ok(option.answer, option.text);
        for (const id of [option.marks, option.needs].filter(Boolean)) assert.ok(ids.includes(id), `${file.id}: ${id}`);
      }
    }
  }
  assert.ok(depositionFiles().length === DEPOSITION_FILE_IDS.length && depositionFiles().every((file) => file.caption && file.counsel && file.defendWitness && file.takeWitness));
  assert.deepEqual(DEPOSITION_MODES, ['defend', 'take']);
  for (const key of OBJECTION_KEYS) assert.ok(OBJECTIONS[key].label && OBJECTIONS[key].note && OBJECTIONS[key].kind);
  assert.equal(OBJECTIONS.foundation.kind, 'form'); assert.equal(OBJECTIONS.vague.kind, 'form');
});

test('exhibits: a question about an unmarked document lacks foundation, the reporter marks what is handed over, and marking stays on the topic', () => {
  const file = DEPOSITIONS.demo;
  // Defending: Exhibit 2 is marked when the examiner hands it over; Exhibit 3 is not, so the question about it lacks foundation.
  let session = startDeposition('demo', 'defend');
  assert.deepEqual(session.exhibits, []);
  assert.equal(effectiveFlaw(file.defend.turns[4], session), 'foundation'); assert.equal(flawKey(file.defend.turns[4], 'california', session), 'foundation');
  session = defendTurn(session, 'none').session;
  const marking = questionEntries(session);
  assert.equal(marking.length, 3); assert.equal(marking[0].who, 'reporter'); assert.match(marking[0].text, /^Marked as Exhibit 2 for identification/); assert.equal(marking[1].who, 'examiner');
  let out = defendTurn(session, 'none');
  assert.equal(out.result, 'clean'); assert.deepEqual(out.session.exhibits, ['ex2']); assert.equal(out.entries[0].who, 'reporter');
  session = out.session;
  assert.deepEqual(questionEntries(session).map((entry) => entry.who), ['examiner'], 'nothing to mark on the next question');
  session = defendTurn(session, 'none').session; session = defendTurn(session, 'none').session;
  assert.equal(currentQuestion(session).needs, 'ex3');
  out = defendTurn(session, 'foundation');
  assert.equal(out.result, 'correct'); assert.equal(out.key, 'foundation'); assert.deepEqual(out.session.exhibits, ['ex2', 'ex3']);
  assert.ok(out.entries.some((entry) => entry.who === 'reporter' && /Exhibit 3/.test(entry.text)), 'the rephrase hands the document over');
  assert.match(out.why, /32\(d\)\(3\)\(B\)/);
  const missed = defendTurn(session, 'none');
  assert.equal(missed.result, 'missed'); assert.deepEqual(missed.session.exhibits, ['ex2']); assert.match(missed.entries.at(-1).text, /^Missed: Objection — lacks foundation/);
  const wrong = defendTurn(session, 'form');
  assert.equal(wrong.result, 'wrong'); assert.match(wrong.why, /better ground was foundation/);
  assert.equal(exhibitsMarked(out.session).map((exhibit) => exhibit.tag).join(', '), 'Exhibit 2, Exhibit 3');
  // Taking: ask about Exhibit 4 before marking it and opposing counsel objects; mark it first and the same question is clean.
  const damages = file.take.topics.findIndex((topic) => topic.topic === 'Damages');
  let take = startDeposition('demo', 'take');
  while (take.turn < damages) take = takeTurn(take, currentQuestion(take).options.find((option) => !option.flaw && !option.needs).index).session;
  const options = currentQuestion(take).options, marks = options.find((option) => option.marks), needs = options.find((option) => option.needs);
  let drawn = takeTurn(take, needs.index);
  assert.equal(drawn.objection, 'foundation'); assert.match(drawn.why, /lacks foundation/);
  const handed = takeTurn(take, marks.index);
  assert.deepEqual(handed.session.exhibits, ['ex4']); assert.equal(handed.marked, 'ex4'); assert.equal(handed.session.turn, damages, 'still on the topic');
  assert.equal(handed.session.tally.clean, take.tally.clean + 1); assert.ok(handed.entries.some((entry) => entry.who === 'reporter'));
  const asked = takeTurn(handed.session, needs.index);
  assert.equal(asked.objection, undefined); assert.equal(asked.session.turn, damages + 1, 'a clean question advances');
  // Marking when nothing clean is left moves on by itself.
  let stuck = takeTurn(take, needs.index).session; stuck = resolveObjection(stuck, 'withdraw').session;
  assert.equal(stuck.turn, damages);
  const last = takeTurn(stuck, marks.index);
  assert.equal(last.session.turn, damages + 1, 'only flawed questions remained');
  assert.throws(() => defendTurn({ ...startDeposition('demo', 'defend'), turn: 1 }, 'hearsay'), /Unknown objection/);
});

test('the court reporter opens the record with the oath and has fixed lines for the clock and the close', () => {
  const opening = openingEntries(startDeposition('demo', 'defend'));
  assert.deepEqual(opening.map((entry) => entry.who), ['reporter', 'witness', 'examiner']);
  assert.match(opening[0].text, /Dana Okafor, please raise your right hand/); assert.equal(opening[1].text, 'I do.'); assert.match(opening[2].text, /^Avery Quill, for the plaintiff/);
  assert.equal(openingEntries(startDeposition('demo', 'take'))[2].who, 'defender');
  assert.match(REPORTER_LINES.timeout, /No objection noted/); assert.ok(REPORTER_LINES.closing);
  assert.equal(DEPO_NPC_FOR_WHO.reporter, 'depo_reporter');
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
  assert.deepEqual(DEPO_NPC_FOR_WHO, { examiner: 'depo_counsel', defender: 'depo_counsel', witness: 'depo_witness', reporter: 'depo_reporter', you: null, note: undefined });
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
  assert.equal(rewardLine({ earned: 0, dmg: 0, paid: false }), 'Practice · 0 gold · No Ethics loss.');
  assert.equal(rewardLine({ earned: 0, dmg: 0, paid: true }), 'Nothing gained, nothing lost.');
  const file = DEPOSITIONS.demo;
  assert.match(introText(file), /100 gold/); assert.match(introText(file), /1 Ethics/); assert.match(introText(file), /first run/i);
  assert.match(introText(file, { defendDone: true }), /including practice/i);
  assert.match(introText(file, { defendDone: true, takeDone: true }), /practice/i);
  const session = { ...startDeposition('demo', 'defend'), paid: true, tally: { correct: 2, wrong: 1, missed: 0, clean: 3 } };
  assert.equal(tallyLine(session), '2 caught · 1 wrong · 0 missed · 3 let through');
  const summary = depositionSummary(session);
  assert.match(summaryText(session, summary, { gold: 10, ethics: 1 }), /earned 10 gold and cost 1 Ethics/);
  assert.match(summaryText({ ...session, paid: false }, summary), /practice/i);
});

test('the table offers two sets of rules: federal, where “form” preserves a defect of form, and California, where the ground must be named', () => {
  assert.deepEqual(DEPOSITION_JURISDICTIONS, ['federal', 'california']);
  assert.throws(() => startDeposition('demo', 'defend', 'texas'), /Unknown deposition rules/);
  const fed = startDeposition('demo', 'defend'), cal = startDeposition('demo', 'defend', 'california');
  assert.equal(fed.jurisdiction, 'federal'); assert.equal(cal.jurisdiction, 'california');
  assert.deepEqual(objectionKeys(fed), ['form', 'foundation', 'speculation', 'mischaracterizes', 'privilege']);
  assert.deepEqual(objectionKeys(cal), ['vague', 'compound', 'argumentative', 'foundation', 'speculation', 'mischaracterizes', 'privilege']);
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
    assert.equal(flawKey(file.defend.turns[2], 'federal'), 'form'); assert.equal(flawKey(file.defend.turns[2], 'california'), 'compound');
  assert.equal(flawKey(file.defend.turns[6], 'california'), 'privilege'); assert.equal(flawKey({ flaw: 'form', ground: 'vague' }, 'california'), 'vague'); assert.equal(flawKey({ flaw: 'form', ground: 'vague' }, 'federal'), 'form'); assert.equal(flawKey({ flaw: null }, 'california'), null);
});

test('under California rules a compound question is caught by name, a bare form objection is not offered, and the notes quote § 2025.460', () => {
  const cal = { ...startDeposition('demo', 'defend', 'california'), turn: 2 };
  assert.throws(() => defendTurn(cal, 'form'), /Unknown objection/);
  const caught = defendTurn(cal, 'compound');
  assert.equal(caught.result, 'correct'); assert.match(caught.why, /2025\.460\(b\)/); assert.match(caught.why, /specific objection/);
  const wrong = defendTurn(cal, 'argumentative');
  assert.equal(wrong.result, 'wrong'); assert.match(wrong.why, /better ground was compound/); assert.match(wrong.why, /2025\.460\(b\)/);
  const missed = defendTurn({ ...cal, turn: 6 }, 'none');
  assert.equal(missed.result, 'missed'); assert.match(missed.why, /2025\.460\(a\)/);
  assert.match(missed.entries.find((entry) => entry.who === 'note').text, /^Missed: Objection — privilege\./);
  const hearsay = defendTurn({ ...cal, turn: 3 }, 'none');
  assert.equal(hearsay.result, 'clean'); assert.match(hearsay.why, /2025\.460\(c\)/);
  // Federal: the same turns quote Rules 30 and 32.
  const fed = startDeposition('demo', 'defend');
  assert.match(defendTurn({ ...fed, turn: 2 }, 'form').why, /32\(d\)\(3\)\(B\)/);
  assert.match(defendTurn({ ...fed, turn: 0 }, 'speculation').why, /30\(c\)\(2\)/);
  assert.match(defendTurn({ ...fed, turn: 3 }, 'none').why, /32\(d\)\(3\)\(A\)/);
  assert.match(defendTurn({ ...fed, turn: 6 }, 'privilege').why, /30\(c\)\(2\)/);
  // Taking: opposing counsel names the ground in California and says “form” federally.
  const takeCal = startDeposition('demo', 'take', 'california'), takeFed = startDeposition('demo', 'take');
  assert.equal(takeTurn(takeCal, 1).entries[1].text, 'Objection — argumentative.'); assert.equal(takeTurn(takeCal, 1).objection, 'argumentative');
  assert.equal(takeTurn(takeFed, 1).entries[1].text, 'Objection — form.'); assert.match(takeTurn(takeFed, 1).why, /32\(d\)\(3\)\(B\)/);
  assert.equal(ruleNote(depositionRules('federal'), null, { cite: 'nothing' }), '');
});

test('a figure seated on the near side of the conference table draws over it, and the far side stays behind', () => {
  const room = ZONES.conference_room, table = room.props.find((prop) => prop.type === 'conftable'), def = PROPS.conftable;
  const tableDepth = (table.x + def.w - 1) + (table.y + def.h - 1) - 0.1;
  for (const x of [4, 5, 6]) assert.ok(actorDepth(room, { x, y: 6 }) > tableDepth, `seat (${x},6) in front of the table`);
  for (const npc of room.npcs.filter((entry) => entry.y === 3)) assert.ok(actorDepth(room, { x: npc.x, y: npc.y }) < tableDepth, `${npc.id} behind the table`);
  assert.ok(actorDepth(room, { x: 3, y: 4 }) < tableDepth, 'the reporter at the west end is behind the table top');
});

test('voices: the most natural English voice of the hinted gender wins, novelty voices lose, and lines are read sentence by sentence', () => {
  const voices = [{ name: 'Fred', lang: 'en-US' }, { name: 'Samantha', lang: 'en-US', default: true }, { name: 'Ava (Premium)', lang: 'en-US' }, { name: 'Daniel', lang: 'en-GB' }, { name: 'Zarvox', lang: 'en-US' }, { name: 'Google US English', lang: 'en-US' }, { name: 'Thomas', lang: 'fr-FR' }, { name: 'Eddy (English (US))', lang: 'en-US' }];
  assert.ok(rankVoice(voices[2]) > rankVoice(voices[1]) && rankVoice(voices[1]) > rankVoice(voices[0]) && rankVoice(voices[4]) < 0 && rankVoice(voices[7]) < 0);
  assert.equal(chooseVoice(voices, { key: 'w', gender: 'female' }).name, 'Ava (Premium)');
  assert.equal(chooseVoice(voices, { key: 'c', gender: 'male' }).name, 'Daniel');
  assert.equal(chooseVoice(voices, { key: 'r' }).name, 'Ava (Premium)', 'no hint: the best English voice');
  assert.equal(chooseVoice([{ name: 'Thomas', lang: 'fr-FR' }], {}).name, 'Thomas', 'no English voice: whatever there is');
  assert.equal(chooseVoice([], {}), null);
  assert.deepEqual(sentences(spokenForm('Fed. R. Civ. P. 30(c)(2): an objection “must be noted.” Really? Yes… fine — done.')), ['Federal Rule of Civil Procedure 30(c)(2): an objection "must be noted."', 'Really?', 'Yes…', 'fine , done.']);
  assert.equal(spokenForm('Cal. Code Civ. Proc. §§ 2017.010 and § 2025.460'), 'California Code of Civil Procedure sections 2017.010 and section 2025.460');
  const robot = deliveryFor({ key: 'depo_reporter:robot', robot: true }), her = deliveryFor({ key: 'w', gender: 'female' }), him = deliveryFor({ key: 'm', gender: 'male' });
  assert.equal(robot.pitch, 0.7); assert.ok(her.pitch > 1 && her.pitch <= 1.08 && him.pitch < 1 && him.pitch >= 0.92);
  for (const d of [her, him]) assert.ok(d.rate >= 0.92 && d.rate <= 1.02);
  assert.equal(clockLabel(20_000), '20 s'); assert.equal(clockLabel(12_400), '13 s'); assert.equal(clockLabel(-5), '0 s');
});

test('the ledger keeps every call, groups them into runs, names the weakest ground and exports Markdown with the rules', () => {
  const p = freshState(); p.zone = 'conference_room'; p.name = 'Test Attorney';
  const now = Date.UTC(2026, 11, 10, 12), ctx = { now };
  applyAction(p, { type: 'deposition_start', mode: 'defend' }, ctx);
  const calls = ['none', 'none', 'form', 'none', 'none', 'speculation', 'privilege', 'speculation', 'mischaracterizes'];
  calls.forEach((choice, i) => applyAction(p, { type: 'deposition_answer', choice, ms: i === 0 ? 99_999 : 4200 }, ctx));
  assert.equal(p.depositionLedger.length, 9); assert.equal(p.depositionLedger[0].ms, 60_000, 'decision time is clamped'); assert.equal(p.depositionLedger[1].ms, 4200);
  assert.deepEqual(p.depoStats, { runs: 1, calls: 9, caught: 4, wrong: 1, missed: 1, passed: 3, asked: 0, drawn: 0 });
  applyAction(p, { type: 'deposition_start', mode: 'take', file: 'goodman' }, ctx);
  applyAction(p, { type: 'deposition_ask', option: 1 }, ctx); applyAction(p, { type: 'deposition_resolve', how: 'withdraw' }, ctx); applyAction(p, { type: 'deposition_ask', option: 0 }, ctx);
  assert.equal(p.depositionLedger.length, 12); assert.equal(p.depoStats.asked, 1); assert.equal(p.depoStats.drawn, 1); assert.equal(p.depoStats.runs, 1);
  const runs = ledgerRuns(p);
  assert.equal(runs.length, 2); assert.equal(runs[0].entries.length, 9); assert.equal(runs[1].file, 'goodman'); assert.equal(runs[1].mode, 'take');
  const summary = ledgerSummary(p);
  assert.equal(summary.caught, 4); assert.equal(summary.missed, 1); assert.equal(summary.wrong, 1); assert.equal(summary.accuracy, 78); assert.equal(summary.weakest.key, 'form');
  const missed = describeEntry(p.depositionLedger[4]);
  assert.match(missed.heading, /^Q5\./); assert.equal(missed.yours, 'No objection'); assert.equal(missed.right, 'Objection — lacks foundation'); assert.match(missed.rule, /32\(d\)\(3\)\(B\)/);
  const md = buildDepositionLedger(p, now);
  assert.match(md, /^# LawScape deposition ledger — Test Attorney/); assert.match(md, /12 calls across 2 runs · exported 2026-12-10/);
  assert.match(md, /\*\*Work on:\*\* Objection — form/); assert.match(md, /## Run 1 — Penrose v\. Juris Stationers, Ltd\. · defending · Federal Rules/); assert.match(md, /## Run 2 — Nguyen v\. Holloway · taking/);
  assert.match(md, /Your call: No objection \(called in 60 s\)/); assert.match(md, /Right call: Objection — form/); assert.match(md, /30\(c\)\(2\)/);
  assert.equal(describeEntry({ file: 'nope', mode: 'defend', turn: 0 }), null);
  // Bad ledger lines are dropped and the cap holds.
  const saved = normalizeSave({ depositionLedger: [...p.depositionLedger, { file: 'x' }, null, { file: 'demo', mode: 'defend', turn: 0, call: 'none', result: 'bogus' }], depoStats: { runs: 2, caught: -1, bogus: 9 } });
  assert.equal(saved.depositionLedger.length, 12); assert.deepEqual(saved.depoStats, { runs: 2, calls: 0, caught: 0, wrong: 0, missed: 0, passed: 0, asked: 0, drawn: 0 });
  const big = normalizeSave({ depositionLedger: Array(250).fill(p.depositionLedger[0]) });
  assert.equal(big.depositionLedger.length, 200);
});

test('the conference screen hides selected and marked exhibits until introduction in each live file', () => {
  for (const { id } of depositionFiles()) {
    const [first, second] = DEPOSITIONS[id].exhibits;
    let session = null;
    const prop = { session: () => session, file: () => id };
    const labels = [];
    const ctx = new Proxy({
      fillText: text => labels.push(text),
      measureText: text => ({ width: text.length * 4 }),
      createLinearGradient: () => ({ addColorStop() {} }),
    }, { get: (obj, key) => obj[key] ?? (() => {}) });
    function draw() {
      labels.length = 0;
      PROPS.exhibits.draw(ctx, 0, 0, prop);
    }
    draw();
    assert.ok(labels.includes('No exhibits introduced')&&!labels.includes(first.name),id);
    session = startDeposition(id, 'take');
    draw();
    assert.ok(!labels.includes(first.name));
    session.exhibits.push(second.id);
    draw();
    assert.ok(!labels.includes(second.name));
    session.introduced.push(second.id);draw();assert.ok(labels.includes(second.name));
    session.exhibits.push(first.id);session.introduced.push(first.id);
    draw();
    assert.ok(labels.includes(first.name), 'show the latest introduction even when marked out of order');
    assert.deepEqual(session.exhibits, [second.id, first.id]);
  }
});
