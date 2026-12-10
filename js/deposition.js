// Deposition practice rules. Pure functions over a small session object so the
// flow can be tested in Node; the panel in js/ui/deposition.js only renders.
//
// A session: { id, mode, turn, transcript, tally, used, pending, done }
//   transcript entries: { who: 'examiner' | 'you' | 'witness' | 'defender' | 'note', text }
//   tally (defend): correct, wrong, missed, clean
//   tally (take):   clean, drawn, withdrawn, pressed, refused

import { DEPOSITIONS, OBJECTIONS, OBJECTION_KEYS } from './data/deposition.js';

export const DEPOSITION_MODES = ['defend', 'take'];

export function depositionFile(id = 'demo') {
  const file = DEPOSITIONS[id];
  if (!file) throw new Error(`Unknown deposition file: ${id}`);
  return file;
}

export function startDeposition(id = 'demo', mode = 'defend') {
  const file = depositionFile(id);
  if (!DEPOSITION_MODES.includes(mode)) throw new Error(`Unknown deposition mode: ${mode}`);
  const intro = mode === 'defend' ? file.defend : file.take;
  return {
    id, mode, turn: 0, used: [], pending: null, done: false,
    transcript: [{ who: 'note', text: intro.side }],
    tally: mode === 'defend'
      ? { correct: 0, wrong: 0, missed: 0, clean: 0 }
      : { clean: 0, drawn: 0, withdrawn: 0, pressed: 0, refused: 0 },
  };
}

// The question on the floor. Defend: the examiner's next question. Take: the
// current topic with the options not yet tried.
export function currentQuestion(session) {
  const file = depositionFile(session.id);
  if (session.done) return null;
  if (session.mode === 'defend') return file.defend.turns[session.turn] || null;
  const topic = file.take.topics[session.turn];
  if (!topic) return null;
  return { topic: topic.topic, options: topic.options.map((option, index) => ({ ...option, index })).filter((option) => !session.used.includes(option.index)) };
}

// Defend mode. `choice` is an objection key or 'none'.
export function defendTurn(session, choice) {
  if (session.mode !== 'defend' || session.done) throw new Error('No question to answer.');
  const file = depositionFile(session.id);
  const turn = file.defend.turns[session.turn];
  if (!turn) throw new Error('The deposition is over.');
  if (choice !== 'none' && !OBJECTION_KEYS.includes(choice)) throw new Error(`Unknown objection: ${choice}`);
  const entries = [{ who: 'examiner', text: turn.q }];
  let result;
  if (choice === 'none') {
    result = turn.flaw ? 'missed' : 'clean';
    entries.push({ who: 'witness', text: turn.answer });
    if (turn.flaw) entries.push({ who: 'note', text: `Missed: ${OBJECTIONS[turn.flaw].label}. ${turn.why}` });
  } else {
    entries.push({ who: 'you', text: OBJECTIONS[choice].label + '.' });
    if (turn.flaw === choice) {
      result = 'correct';
      if (choice === 'privilege') {
        entries.push({ who: 'you', text: 'I instruct the witness not to answer.' });
        entries.push({ who: 'examiner', text: turn.rephrase });
      } else {
        entries.push({ who: 'examiner', text: `I’ll rephrase. ${turn.rephrase}` });
      }
      entries.push({ who: 'witness', text: turn.rephrasedAnswer });
      entries.push({ who: 'note', text: `Good objection. ${turn.why}` });
    } else {
      result = 'wrong';
      entries.push({ who: 'examiner', text: 'Noted for the record. The witness may answer.' });
      entries.push({ who: 'witness', text: turn.answer });
      const better = turn.flaw ? `The better ground was ${OBJECTIONS[turn.flaw].short.toLowerCase()}. ` : 'There was nothing to object to. ';
      entries.push({ who: 'note', text: `${better}${turn.why}` });
    }
  }
  const tally = { ...session.tally, [result]: session.tally[result] + 1 };
  const nextTurn = session.turn + 1;
  const next = { ...session, turn: nextTurn, tally, transcript: [...session.transcript, ...entries], done: nextTurn >= file.defend.turns.length };
  return { session: next, result, entries, why: turn.why };
}

// Take mode. Pick one of the current topic's options by its index.
export function takeTurn(session, optionIndex) {
  if (session.mode !== 'take' || session.done) throw new Error('No question to ask.');
  if (session.pending) throw new Error('Answer the objection first.');
  const file = depositionFile(session.id);
  const topic = file.take.topics[session.turn];
  const option = topic?.options[optionIndex];
  if (!option || session.used.includes(optionIndex)) throw new Error('That question is not available.');
  const entries = [{ who: 'you', text: option.text }];
  const used = [...session.used, optionIndex];
  if (option.flaw) {
    entries.push({ who: 'defender', text: `${OBJECTIONS[option.flaw].label}.${option.flaw === 'privilege' ? ' I instruct the witness not to answer.' : ''}` });
    const tally = { ...session.tally, drawn: session.tally.drawn + 1 };
    const next = { ...session, used, tally, pending: { optionIndex, flaw: option.flaw }, transcript: [...session.transcript, ...entries] };
    return { session: next, objection: option.flaw, entries, why: option.why };
  }
  entries.push({ who: 'witness', text: option.answer });
  return advanceTopic({ ...session, used, tally: { ...session.tally, clean: session.tally.clean + 1 }, transcript: [...session.transcript, ...entries] }, entries, file);
}

// After opposing counsel objects: withdraw the question (and pick another) or
// press on. The witness answers a pressed question unless the ground was
// privilege, in which case the instruction stands.
export function resolveObjection(session, action) {
  if (!session.pending) throw new Error('No objection is pending.');
  const file = depositionFile(session.id);
  const topic = file.take.topics[session.turn];
  const option = topic.options[session.pending.optionIndex];
  const entries = [];
  if (action === 'withdraw') {
    entries.push({ who: 'you', text: 'Withdrawn. Let me rephrase.' });
    entries.push({ who: 'note', text: option.why });
    const remaining = topic.options.filter((_, index) => !session.used.includes(index));
    const next = { ...session, pending: null, tally: { ...session.tally, withdrawn: session.tally.withdrawn + 1 }, transcript: [...session.transcript, ...entries] };
    if (!remaining.length) return advanceTopic(next, entries, file);
    return { session: next, entries };
  }
  if (action !== 'proceed') throw new Error(`Unknown resolution: ${action}`);
  if (session.pending.flaw === 'privilege') {
    entries.push({ who: 'you', text: 'Please answer the question.' });
    entries.push({ who: 'defender', text: 'The instruction stands. Move on, counsel.' });
    entries.push({ who: 'note', text: option.why });
    return advanceTopic({ ...session, pending: null, tally: { ...session.tally, refused: session.tally.refused + 1 }, transcript: [...session.transcript, ...entries] }, entries, file);
  }
  entries.push({ who: 'you', text: 'The witness may answer.' });
  entries.push({ who: 'witness', text: option.answer });
  entries.push({ who: 'note', text: `The answer is on the record, subject to the objection. ${option.why}` });
  return advanceTopic({ ...session, pending: null, tally: { ...session.tally, pressed: session.tally.pressed + 1 }, transcript: [...session.transcript, ...entries] }, entries, file);
}

function advanceTopic(session, entries, file) {
  const turn = session.turn + 1;
  return { session: { ...session, turn, used: [], done: turn >= file.take.topics.length }, entries };
}

export function depositionSummary(session) {
  const { tally, mode } = session;
  const file = depositionFile(session.id);
  if (mode === 'defend') {
    const total = file.defend.turns.length;
    const flawed = file.defend.turns.filter((turn) => turn.flaw).length;
    const lines = [
      `${tally.correct} of ${flawed} objectionable questions caught.`,
      `${tally.missed} missed, ${tally.wrong} objections made without a good ground.`,
      `${tally.clean} proper questions let through cleanly out of ${total - flawed}.`,
    ];
    const verdict = tally.correct === flawed && tally.wrong === 0 ? 'A clean defence of the witness.'
      : tally.correct >= Math.ceil(flawed / 2) ? 'A fair defence. Watch for the ones that got by.'
        : 'The record is full of waived objections. Read the notes and try again.';
    return { lines, verdict };
  }
  const total = file.take.topics.length;
  const lines = [
    `${tally.clean} of ${total} topics covered with a clean question.`,
    `${tally.drawn} objections drawn: ${tally.withdrawn} withdrawn, ${tally.pressed} pressed, ${tally.refused} refused on privilege.`,
  ];
  const verdict = tally.drawn === 0 ? 'Every question was usable. Opposing counsel never stood up.'
    : tally.clean === total ? 'You covered the file. Fewer objections next time makes a cleaner transcript.'
      : 'Some topics never got a usable answer. Ask one plain question at a time.';
  return { lines, verdict };
}
