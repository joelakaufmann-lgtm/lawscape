// Deposition practice rules. Pure functions over a small session object so the
// flow can be tested in Node; the panel in js/ui/deposition.js only renders.
//
// A session: { id, mode, jurisdiction, turn, exhibits, transcript, tally, used, pending, done }
//   transcript entries: { who: 'examiner' | 'you' | 'witness' | 'defender' | 'reporter' | 'note', text }
//   exhibits: ids of the file's documents the court reporter has marked so far
//   tally (defend): correct, wrong, missed, clean
//   tally (take):   clean, drawn, withdrawn, pressed, refused

import { DEPOSITIONS, OBJECTIONS, DEPOSITION_RULES } from './data/deposition.js';

export const DEPOSITION_MODES = ['defend', 'take'];
export const DEPOSITION_JURISDICTIONS = Object.keys(DEPOSITION_RULES);
export const DEPOSITION_FILE_IDS = Object.keys(DEPOSITIONS);

export function depositionRules(jurisdiction = 'federal') {
  const rules = DEPOSITION_RULES[jurisdiction];
  if (!rules) throw new Error(`Unknown deposition rules: ${jurisdiction}`);
  return rules;
}
// The objections the defending attorney may make under a session's rules.
export function objectionKeys(session) { return depositionRules(session.jurisdiction).keys; }

// What is actually wrong with a question, given what has been marked so far: a
// question about a document that is not yet before the witness lacks
// foundation, whatever else the author wrote; otherwise the authored flaw.
export function effectiveFlaw(item, session = null) {
  if (!item) return null;
  if (item.needs && !(session?.exhibits || []).includes(item.needs)) return 'foundation';
  return item.flaw || null;
}
// The ground that fits a flawed question under those rules: a bare "form" where
// the rules accept it, else the specific defect (compound, argumentative, vague).
export function flawKey(item, jurisdiction, session = null) {
  const flaw = effectiveFlaw(item, session);
  if (!flaw) return null;
  if (flaw === 'form' && !depositionRules(jurisdiction).formGeneric) return item.ground || 'form';
  return flaw;
}
// The rule to quote after a turn: how the objection should have been made (or
// why none was needed), under the session's rules.
export function ruleNote(rules, key, { wrong = false, cite = null } = {}) {
  if (wrong) return rules.manner;
  if (!key) return cite && rules[cite] ? rules[cite] : '';
  return OBJECTIONS[key].kind === 'privilege' ? rules.instruct : rules.form;
}

// Which NPC at the conference table speaks a transcript entry. `null` is the
// player; notes are read, not spoken.
export const DEPO_NPC_FOR_WHO = { examiner: 'depo_counsel', defender: 'depo_counsel', witness: 'depo_witness', reporter: 'depo_reporter', you: null, note: undefined };

// What the court reporter says. The oath and the closing are spoken at the
// table; the marking line goes on the record whenever a document is handed over.
export const REPORTER_LINES = {
  oath: (witness) => `We are on the record. ${witness}, please raise your right hand. Do you swear or affirm that the testimony you are about to give will be the truth, the whole truth and nothing but the truth?`,
  sworn: 'I do.',
  timeout: 'No objection noted. The witness may answer.',
  closing: 'We are off the record.',
};
export function exhibitEntry(file, id) {
  const exhibit = (file.exhibits || []).find((item) => item.id === id);
  if (!exhibit) throw new Error(`Unknown exhibit: ${id}`);
  return { who: 'reporter', text: `Marked as ${exhibit.tag} for identification: ${exhibit.name}.` };
}
export function exhibitsMarked(session) {
  const file = depositionFile(session.id);
  return (file.exhibits || []).filter((exhibit) => (session.exhibits || []).includes(exhibit.id));
}

// The two people across the table for a session (or, idle, for the defend
// side of the file): names and looks for the seated NPCs.
export function depositionRoles(session = null, fileId = 'demo') {
  const file = depositionFile(session?.id || fileId);
  const mode = DEPOSITION_MODES.includes(session?.mode) ? session.mode : 'defend';
  const side = file[mode];
  return {
    witness: { name: side.witness.name, role: side.witness.role, look: side.witness.look },
    counsel: { name: file.counsel.name, role: file.counsel.role, look: file.counsel.look },
    counselWho: mode === 'defend' ? 'examiner' : 'defender',
    mode,
  };
}

export function depositionFile(id = 'demo') {
  const file = DEPOSITIONS[id];
  if (!file) throw new Error(`Unknown deposition file: ${id}`);
  return file;
}
// Every file on the table, for the picker.
export function depositionFiles() {
  return DEPOSITION_FILE_IDS.map((id) => {
    const file = DEPOSITIONS[id];
    return { id, caption: file.caption, court: file.court, summary: file.summary, counsel: file.counsel.name, defendWitness: file.defend.witness.name, takeWitness: file.take.witness.name, exhibits: (file.exhibits || []).length };
  });
}

// The lines that open a deposition: the reporter swears the witness, then
// opposing counsel speaks (as examiner, or handing the witness over).
export function openingEntries(session) {
  const roles = depositionRoles(session);
  const counsel = session.mode === 'defend'
    ? `${roles.counsel.name}, for the plaintiff. ${roles.witness.name}, I will be asking you some questions today.`
    : `${roles.counsel.name}, for the plaintiff, defending. Your witness, counsel.`;
  return [
    { who: 'reporter', text: REPORTER_LINES.oath(roles.witness.name) },
    { who: 'witness', text: REPORTER_LINES.sworn },
    { who: roles.counselWho, text: counsel },
  ];
}

export function startDeposition(id = 'demo', mode = 'defend', jurisdiction = 'federal') {
  const file = depositionFile(id);
  if (!DEPOSITION_MODES.includes(mode)) throw new Error(`Unknown deposition mode: ${mode}`);
  depositionRules(jurisdiction);
  const intro = mode === 'defend' ? file.defend : file.take;
  return {
    id, mode, jurisdiction, turn: 0, used: [], pending: null, done: false, exhibits: [], introduced: [],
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

// Defend mode: the entries put on the record when the examiner asks the current
// question (the reporter marks a handed-over exhibit first). The scene shows
// these while the player decides, so the reducer's reply skips them.
export function questionEntries(session) {
  const turn = currentQuestion(session);
  if (!turn || session.mode !== 'defend') return [];
  const entries = [];
  if (turn.marks && !session.exhibits.includes(turn.marks)) entries.push(exhibitEntry(depositionFile(session.id), turn.marks));
  if(turn.introduces)entries.push(introduction(session,turn.introduces));
  entries.push({ who: 'examiner', text: turn.q });
  return entries;
}

const mark = (session, id) => (id && !session.exhibits.includes(id) ? [...session.exhibits, id] : session.exhibits);

// Defend mode. `choice` is an objection key or 'none'.
export function defendTurn(session, choice) {
  if (session.mode !== 'defend' || session.done) throw new Error('No question to answer.');
  const file = depositionFile(session.id);
  const turn = file.defend.turns[session.turn];
  if (!turn) throw new Error('The deposition is over.');
  const rules = depositionRules(session.jurisdiction);
  if (choice !== 'none' && !rules.keys.includes(choice)) throw new Error(`Unknown objection: ${choice}`);
  const key = flawKey(turn, session.jurisdiction, session);
  const entries = questionEntries(session);
  let exhibits = mark(session, turn.marks);
  let result, why;
  if (choice === 'none') {
    result = key ? 'missed' : 'clean';
    entries.push({ who: 'witness', text: turn.answer });
    why = `${turn.why} ${ruleNote(rules, key, { cite: turn.cite })}`.trim();
    if (key) entries.push({ who: 'note', text: `Missed: ${OBJECTIONS[key].label}. ${why}` });
  } else {
    entries.push({ who: 'you', text: OBJECTIONS[choice].label + '.' });
    if (key === choice) {
      result = 'correct';
      if (choice === 'privilege') {
        entries.push({ who: 'you', text: 'I instruct the witness not to answer.' });
        entries.push({ who: 'examiner', text: turn.rephrase });
      } else {
        // A sustained foundation objection is cured by marking the document.
        if (key === 'foundation' && turn.needs) { entries.push(exhibitEntry(file, turn.needs)); exhibits = mark({ ...session, exhibits }, turn.needs); }
        entries.push({ who: 'examiner', text: `I’ll rephrase. ${turn.rephrase}` });
      }
      entries.push({ who: 'witness', text: turn.rephrasedAnswer });
      why = `${turn.why} ${ruleNote(rules, key)}`.trim();
      entries.push({ who: 'note', text: `Good objection. ${why}` });
    } else {
      result = 'wrong';
      entries.push({ who: 'examiner', text: 'Noted for the record. The witness may answer.' });
      entries.push({ who: 'witness', text: turn.answer });
      const better = key ? `The better ground was ${OBJECTIONS[key].short.toLowerCase()}. ` : 'There was nothing to object to. ';
      why = `${better}${turn.why} ${ruleNote(rules, key, { wrong: true })}`.trim();
      entries.push({ who: 'note', text: why });
    }
  }
  const tally = { ...session.tally, [result]: session.tally[result] + 1 };
  const nextTurn = session.turn + 1;
  const next = { ...session, turn: nextTurn, tally, exhibits,introduced:introduce(session,turn.introduces), transcript: [...session.transcript, ...entries], done: nextTurn >= file.defend.turns.length };
  return { session: next, result, key, entries, why };
}

// Does the topic still hold a question the witness can answer cleanly, given
// what has been marked? If not, marking the last exhibit moves the file on.
function hasCleanOption(topic, session) {
  return topic.options.some((option, index) => !session.used.includes(index) && !effectiveFlaw(option, session));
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
  const key = flawKey(option, session.jurisdiction, session);
  if (key) {
    const rules = depositionRules(session.jurisdiction);
    entries.push({ who: 'defender', text: `${OBJECTIONS[key].label}.${key === 'privilege' ? ' I instruct the witness not to answer.' : ''}` });
    const tally = { ...session.tally, drawn: session.tally.drawn + 1 };
    const next = { ...session, used, tally, pending: { optionIndex, flaw: key }, transcript: [...session.transcript, ...entries] };
    return { session: next, objection: key, key, entries, why: `${option.why} ${ruleNote(rules, key)}`.trim() };
  }
  const marking = !!option.marks && !session.exhibits.includes(option.marks);
  if (marking) entries.push(exhibitEntry(file, option.marks));
  if(option.introduces)entries.push(introduction(session,option.introduces));
  entries.push({ who: 'witness', text: option.answer });
  const next = { ...session, used, introduced:introduce(session,option.introduces),exhibits: mark(session, option.marks), tally: { ...session.tally, clean: session.tally.clean + 1 }, transcript: [...session.transcript, ...entries] };
  // Handing over an exhibit stays on the topic while a usable question remains.
  if (marking && hasCleanOption(topic, next)) return { session: next, key: null, entries, marked: option.marks };
  return { ...advanceTopic(next, entries, file), key: null, marked: marking ? option.marks : null };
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
    const next = { ...session, pending: null, tally: { ...session.tally, withdrawn: session.tally.withdrawn + 1 }, transcript: [...session.transcript, ...entries] };
    if (!hasCleanOption(topic, next) && !topic.options.some((_, index) => !next.used.includes(index) && topic.options[index].marks && !next.exhibits.includes(topic.options[index].marks))) return advanceTopic(next, entries, file);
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
    const flawed = file.defend.turns.filter((turn) => turn.flaw || turn.needs).length;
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
    `${tally.clean} clean questions across ${total} topics.`,
    `${tally.drawn} objections drawn: ${tally.withdrawn} withdrawn, ${tally.pressed} pressed, ${tally.refused} refused on privilege.`,
  ];
  const verdict = tally.drawn === 0 ? 'Every question was usable. Opposing counsel never stood up.'
    : tally.clean >= total ? 'You covered the file. Fewer objections next time makes a cleaner transcript.'
      : 'Some topics never got a usable answer. Ask one plain question at a time.';
  return { lines, verdict };
}

function introduction(s,id){
  const document=depositionFile(s.id).exhibits.find(e=>e.id===id);
  return {who:s.mode==='defend'?'examiner':'you',text:'I introduce '+document.tag+' into evidence.',introduction:id};
}
export function introduce(s,id){
  return id?[...new Set([...(s.introduced||[]),id])]:s.introduced||[];
}
export function exhibitsIntroduced(s){
  return s?(depositionFile(s.id).exhibits||[]).filter(e=>s.introduced?.includes(e.id)):[];
}
