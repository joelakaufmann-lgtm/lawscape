// Deposition scene controller. The deposition plays out in the conference
// room: you take a seat on the near side of the table, the witness and
// opposing counsel sit across it with the court reporter at the end, their
// lines appear as speech bubbles (and are spoken, if the browser has voices),
// and the score pauses while the record is open. The rules and rewards run in
// the shared reducer (js/economy.js) through `act`; this file only sequences
// the scene, the dialogue box between turns and the objection clock.

import { OBJECTIONS, DEPOSITION_RULES } from '../data/deposition.js';
import { depositionFile, depositionFiles, currentQuestion, depositionRoles, depositionRules, objectionKeys, questionEntries, openingEntries, exhibitsMarked, REPORTER_LINES } from '../deposition.js';
import { sceneFor, sceneDuration, rewardLine, introText, summaryText, tallyLine, clockLabel } from '../deposition-scene.js';
import { dayKey, DEPOSITION_OBJECTION_MS } from '../data/work.js';
import { showDialogueTimer, hideDialogueTimer } from './dialogue.js';

export const WHO = { examiner: 'Opposing counsel', defender: 'Opposing counsel', witness: 'Witness', reporter: 'Court reporter', you: 'You', note: 'For the record' };
const CLOCK_TICK_MS = 250;

export function createDepositionScene({ act, showDialogue, hideDialogue, say, clearScene, buildNpcs, sfx = () => {}, openTranscript, onDisbarred = () => {}, getState, now = () => Date.now(), sit = () => {}, stand = () => {}, music = () => {}, getRules = () => 'federal', setRules = () => {}, getFile = () => 'demo', setFile = () => {} }) {
  let log = [], totals = { gold: 0, ethics: 0 }, timers = new Set(), onRecord = false, askedAt = 0, clock = null;
  const session = () => getState().deposition;
  const live = () => { const s = session(); return !!s && !s.done; };
  const fileId = () => (depositionFiles().some((file) => file.id === getFile()) ? getFile() : 'demo');
  const file = () => depositionFile(session()?.id || fileId());
  const rulesOf = (s) => depositionRules(s?.jurisdiction || getRules());

  function later(fn, ms) {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
  }
  function goOnRecord() { if (!onRecord) { onRecord = true; music(true); } sit(); }
  function offRecord(restorePosition = true) { if (onRecord) { onRecord = false; music(false); } stand(restorePosition); }
  function cancel() {
    stopClock();
    for (const t of timers) clearTimeout(t);
    timers.clear();
    clearScene?.();
    offRecord(false);
  }

  // The objection clock: a bar under the question that drains for 20 seconds.
  // When it runs out the reporter notes that no objection was made and the
  // witness answers, which the reducer scores as "no objection".
  function startClock(onExpire) {
    // A player may open the viewer during the reporter's introduction.
    document.querySelector('.exhibit-reader[open]')?.close();
    stopClock();
    const deadline = now() + DEPOSITION_OBJECTION_MS;
    const name = document.getElementById('dialogue-name');
    const base = name ? name.textContent : '';
    const tick = () => {
      const left = deadline - now();
      if (left <= 0) { stopClock(); onExpire(); return; }
      showDialogueTimer(left / DEPOSITION_OBJECTION_MS);
      if (name) name.textContent = `${base} · ${clockLabel(left)}`;
      clock = setTimeout(tick, CLOCK_TICK_MS);
    };
    tick();
  }
  function stopClock() {
    if (clock) { clearTimeout(clock); clock = null; }
    hideDialogueTimer();
  }
  const elapsed = () => Math.max(0, now() - askedAt);

  // Speak the new entries, then (after they have been read) carry on.
  function play(result, { skip = 0, note = null } = {}) {
    // A reporter's note made before the answer (the clock running out) goes
    // on the record after the question it answers, not before it.
    log.push(...(note ? [...result.entries.slice(0, skip), note, ...result.entries.slice(skip)] : result.entries));
    totals.gold += result.earned || 0; totals.ethics += result.dmg || 0;
    const lines = sceneFor(result.entries, { skip });
    const wait = lines.length ? say(lines) ?? sceneDuration(lines) : 0;
    if (result.objection || result.result === 'correct' || result.result === 'wrong') sfx('gavel');
    if (result.marked) later(() => sfx('click'), 300);
    if (result.earned > 0) later(() => sfx('coin'), Math.max(0, wait - 600));
    later(() => {
      if (result.disbarred) { offRecord(false); buildNpcs(); onDisbarred(result); return; }
      showDialogue({
        name: 'For the record',
        text: `${rewardLine(result)} ${result.why || ''}`.trim(),
        choices: [
          { label: result.done ? 'Off the record' : result.pending ? 'Answer the objection' : 'Next question', fn: prompt },
          { label: 'Read the transcript', fn: () => readBack(prompt) },
        ],
      });
    }, wait + 250);
  }

  function step(action, options) {
    stopClock();
    hideDialogue();
    return act({ ...action, ms: elapsed() }).then((envelope) => play(envelope.result, options)).catch(() => { if (!live()) { offRecord(); buildNpcs(); } });
  }

  function readBack(back) { openTranscript(log, back, { exhibits: session() ? exhibitsMarked(session()) : [], session: session() }); }

  // The dialogue for the current turn, read fresh from state each time so a
  // reload or a lost reply lands back on the right question.
  function prompt() {
    const s = session();
    if (!s) return;
    if (s.done) { finish(); return; }
    goOnRecord();
    const roles = depositionRoles(s), f = file(), rules = rulesOf(s);
    const leave = { label: 'Leave the table', fn: quit };
    askedAt = now();
    if (s.mode === 'defend') {
      const q = currentQuestion(s), entries = questionEntries(s);
      say(sceneFor(entries));
      const skip = entries.length;
      showDialogue({
        name: `${roles.counsel.name} · question ${s.turn + 1} of ${f.defend.turns.length} · ${rules.short}`,
        text: q.q,
        choices: [
          ...objectionKeys(s).map((key) => ({ label: OBJECTIONS[key].label, fn: () => step({ type: 'deposition_answer', choice: key }, { skip }) })),
          { label: 'No objection — let the witness answer', fn: () => step({ type: 'deposition_answer', choice: 'none' }, { skip }) },
          leave,
        ],
      });
      startClock(() => {
        hideDialogue();
        const note = { who: 'reporter', text: REPORTER_LINES.timeout };
        const wait = say(sceneFor([note])) ?? sceneDuration(sceneFor([note]));
        later(() => step({ type: 'deposition_answer', choice: 'none' }, { skip, note }), Math.min(wait, 1800));
      });
      return;
    }
    if (s.pending) {
      const flaw = s.pending.flaw;
      const cite = OBJECTIONS[flaw].kind === 'privilege' ? rules.instruct : rules.form;
      showDialogue({
        name: `${roles.counsel.name} objects: ${OBJECTIONS[flaw].short}`,
        text: `${OBJECTIONS[flaw].note} ${cite}`,
        choices: [
          { label: 'Withdraw and rephrase', fn: () => step({ type: 'deposition_resolve', how: 'withdraw' }) },
          { label: flaw === 'privilege' ? 'Insist on an answer' : 'Proceed — the witness may answer', fn: () => step({ type: 'deposition_resolve', how: 'proceed' }) },
          leave,
        ],
      });
      return;
    }
    const q = currentQuestion(s);
    const marked = exhibitsMarked(s).map((exhibit) => exhibit.tag);
    showDialogue({
      name: `Topic ${s.turn + 1} of ${f.take.topics.length}: ${q.topic} · ${rules.short}`,
      text: `Choose the question you put to ${roles.witness.name}.${marked.length ? ` Marked so far: ${marked.join(', ')}.` : ''}`,
      choices: [...q.options.map((option) => ({ label: option.text, fn: () => step({ type: 'deposition_ask', option: option.index }) })), leave],
    });
  }

  function finish() {
    const s = session();
    if (!s) return;
    const closing = { who: 'reporter', text: REPORTER_LINES.closing };
    if (log.at(-1)?.text !== closing.text) { log.push(closing); say(sceneFor([closing])); }
    offRecord();
    const text = summaryText(s, s.summary || { verdict: 'Off the record.', lines: [`${tallyLine(s)}.`] }, totals);
    showDialogue({
      name: 'Off the record',
      text,
      choices: [
        { label: 'Close the file', fn: () => quit() },
        { label: 'Read the transcript', fn: () => readBack(finish) },
      ],
    });
  }

  function quit() {
    stopClock();
    hideDialogue();
    for (const t of timers) clearTimeout(t);
    timers.clear();
    clearScene?.();
    offRecord();
    return act({ type: 'deposition_quit' }).catch(() => {}).finally(() => buildNpcs());
  }

  function begin(mode) {
    hideDialogue();
    log = []; totals = { gold: 0, ethics: 0 };
    const jurisdiction = getRules();
    return act({ type: 'deposition_start', file: fileId(), mode, jurisdiction }).then((envelope) => {
      const f = file(), side = f[mode], rules = rulesOf(session());
      log.push({ who: 'note', text: `${side.side} Taken under the ${rules.label}.` });
      buildNpcs();
      goOnRecord();
      const opening = openingEntries(session());
      log.push(...opening);
      const lines = sceneFor(opening);
      const wait = say(lines) ?? sceneDuration(lines);
      if (!envelope.result.paid) later(() => sfx('click'), 10);
      later(prompt, wait + 200);
    }).catch(() => {});
  }

  // Which of the files on the table to take up next.
  function chooseFile() {
    showDialogue({
      name: 'Conference Room — The Files',
      text: 'Five fictional matters, each with a witness to defend or to depose. The first completed run of each side per day pays, whichever file you take up.',
      choices: [
        ...depositionFiles().map((entry) => ({ label: `${entry.caption} · ${entry.defendWitness}${entry.id === fileId() ? ' (current)' : ''}`, fn: () => { setFile(entry.id); open(); } })),
        { label: 'Back' , fn: () => open() },
      ],
    });
  }

  // From the table or from any NPC: resume a live run, or offer to start one.
  function open({ npc = null } = {}) {
    if (live()) { prompt(); return; }
    const s = getState(), f = depositionFile(fileId()), today = dayKey(now());
    const doneToday = (mode) => Object.entries(s.depositionPaid || {}).some(([key, day]) => key.endsWith(`:${mode}`) && day === today);
    const defendDone = doneToday('defend'), takeDone = doneToday('take');
    const roles = depositionRoles(null, fileId()), rules = depositionRules(getRules());
    const other = DEPOSITION_RULES[rules.id === 'federal' ? 'california' : 'federal'];
    const npcName = npc ? (typeof npc.name === 'function' ? npc.name() : npc.name) : null;
    if (npc?.id === 'depo_reporter') {
      showDialogue({
        name: npcName,
        text: `“I keep the record: the oath, every question and answer, and each exhibit as it is marked. When you defend, the clock under the question gives you ${Math.round(DEPOSITION_OBJECTION_MS / 1000)} seconds to object; after that I note that no objection was made and the witness answers. Everything said at this table is in the transcript and in your ledger.”`,
        choices: [{ label: 'Start a deposition', fn: () => open() }, { label: 'Read back the record', fn: () => readBack(() => {}) }, { label: 'Thank you' }],
      });
      return;
    }
    const intro = npc
      ? (npc.id === 'depo_counsel' ? `${roles.counsel.name}, for the plaintiff. Shall we go on the record?` : 'Ready when you are, counselor.')
      : `${introText(f, { defendDone, takeDone })} Rules: ${rules.label}.`;
    showDialogue({
      name: npc ? npcName : `Conference Room — ${f.caption}`,
      text: intro,
      choices: npc
        ? [{ label: 'Start a deposition', fn: () => open() }, { label: 'Not now' }]
        : [
          { label: `Defend ${f.defend.witness.name} (object to bad questions)${defendDone ? ' · practice' : ''}`, fn: () => begin('defend') },
          { label: `Take ${f.take.witness.name}’s deposition (ask the questions)${takeDone ? ' · practice' : ''}`, fn: () => begin('take') },
          { label: 'Choose another file', fn: chooseFile },
          { label: `Switch to the ${other.label}`, fn: () => { setRules(other.id); open(); } },
          { label: 'Not now' },
        ],
    });
  }

  return { open, resume: prompt, cancel, quit, transcript: () => readBack(() => {}), get log() { return log; }, active: live, timed: () => clock !== null, WHO };
}
