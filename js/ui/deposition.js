// Deposition scene controller. The deposition plays out in the conference
// room: you take a seat on the near side of the table, the witness and
// opposing counsel sit across it, their lines appear as speech bubbles (and
// are spoken, if the browser has voices), and the score pauses while the
// record is open. The rules and rewards run in the shared reducer
// (js/economy.js) through `act`; this file only sequences the scene and the
// dialogue box between turns.

import { OBJECTIONS, DEPOSITION_RULES } from '../data/deposition.js';
import { depositionFile, currentQuestion, depositionRoles, depositionRules, objectionKeys } from '../deposition.js';
import { sceneFor, sceneDuration, rewardLine, introText, summaryText, tallyLine } from '../deposition-scene.js';
import { dayKey } from '../data/work.js';

export const WHO = { examiner: 'Opposing counsel', defender: 'Opposing counsel', witness: 'Witness', you: 'You', note: 'For the record' };

export function createDepositionScene({ act, showDialogue, hideDialogue, say, clearScene, buildNpcs, sfx = () => {}, openTranscript, onDisbarred = () => {}, getState, now = () => Date.now(), sit = () => {}, stand = () => {}, music = () => {}, getRules = () => 'federal', setRules = () => {} }) {
  let log = [], totals = { gold: 0, ethics: 0 }, timers = new Set(), onRecord = false;
  const session = () => getState().deposition;
  const live = () => { const s = session(); return !!s && !s.done; };
  const file = () => depositionFile(session()?.id || 'demo');
  const rulesOf = (s) => depositionRules(s?.jurisdiction || getRules());

  function later(fn, ms) {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
  }
  function goOnRecord() { if (!onRecord) { onRecord = true; music(true); } sit(); }
  function offRecord(restorePosition = true) { if (onRecord) { onRecord = false; music(false); } stand(restorePosition); }
  function cancel() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    clearScene?.();
    offRecord(false);
  }

  // Speak the new entries, then (after they have been read) carry on.
  function play(result, { skip = 0 } = {}) {
    log.push(...result.entries);
    totals.gold += result.earned || 0; totals.ethics += result.dmg || 0;
    const lines = sceneFor(result.entries, { skip });
    const wait = lines.length ? say(lines) ?? sceneDuration(lines) : 0;
    if (result.objection || result.result === 'correct' || result.result === 'wrong') sfx('gavel');
    if (result.earned > 0) later(() => sfx('coin'), Math.max(0, wait - 600));
    later(() => {
      if (result.disbarred) { offRecord(false); buildNpcs(); onDisbarred(result); return; }
      showDialogue({
        name: 'For the record',
        text: `${rewardLine(result)} ${result.why || ''}`.trim(),
        choices: [
          { label: result.done ? 'Off the record' : result.pending ? 'Answer the objection' : 'Next question', fn: prompt },
          { label: 'Read the transcript', fn: () => openTranscript(log, prompt) },
        ],
      });
    }, wait + 250);
  }

  function step(action, options) {
    hideDialogue();
    return act(action).then((envelope) => play(envelope.result, options)).catch(() => { if (!live()) { offRecord(); buildNpcs(); } });
  }

  // The dialogue for the current turn, read fresh from state each time so a
  // reload or a lost reply lands back on the right question.
  function prompt() {
    const s = session();
    if (!s) return;
    if (s.done) { finish(); return; }
    goOnRecord();
    const roles = depositionRoles(s), f = file(), rules = rulesOf(s);
    const leave = { label: 'Leave the table', fn: quit };
    if (s.mode === 'defend') {
      const q = currentQuestion(s);
      say(sceneFor([{ who: 'examiner', text: q.q }]));
      showDialogue({
        name: `${roles.counsel.name} · question ${s.turn + 1} of ${f.defend.turns.length} · ${rules.short}`,
        text: q.q,
        choices: [
          ...objectionKeys(s).map((key) => ({ label: OBJECTIONS[key].label, fn: () => step({ type: 'deposition_answer', choice: key }, { skip: 1 }) })),
          { label: 'No objection — let the witness answer', fn: () => step({ type: 'deposition_answer', choice: 'none' }, { skip: 1 }) },
          leave,
        ],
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
    showDialogue({
      name: `Topic ${s.turn + 1} of ${f.take.topics.length}: ${q.topic} · ${rules.short}`,
      text: `Choose the question you put to ${roles.witness.name}.`,
      choices: [...q.options.map((option) => ({ label: option.text, fn: () => step({ type: 'deposition_ask', option: option.index }) })), leave],
    });
  }

  function finish() {
    const s = session();
    if (!s) return;
    offRecord();
    const text = summaryText(s, s.summary || { verdict: 'Off the record.', lines: [tallyLine(s)] }, totals);
    showDialogue({
      name: 'Off the record',
      text,
      choices: [
        { label: 'Close the file', fn: () => quit() },
        { label: 'Read the transcript', fn: () => openTranscript(log, finish) },
      ],
    });
  }

  function quit() {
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
    return act({ type: 'deposition_start', file: 'demo', mode, jurisdiction }).then((envelope) => {
      const f = file(), side = f[mode], roles = depositionRoles(session()), rules = rulesOf(session());
      log.push({ who: 'note', text: `${side.side} Taken under the ${rules.label}.` });
      buildNpcs();
      goOnRecord();
      const opener = mode === 'defend'
        ? `${roles.counsel.name}, for the plaintiff. We are on the record. ${roles.witness.name}, you understand you are under oath?`
        : `${roles.counsel.name}, for the plaintiff, defending. Your witness, counsel.`;
      const lines = sceneFor([{ who: roles.counselWho, text: opener }, ...(mode === 'defend' ? [{ who: 'witness', text: 'I do.' }] : [])]);
      const wait = say(lines) ?? sceneDuration(lines);
      if (!envelope.result.paid) later(() => sfx('click'), 10);
      later(prompt, wait + 200);
    }).catch(() => {});
  }

  // From the table or from either NPC: resume a live run, or offer to start one.
  function open({ npc = null } = {}) {
    if (live()) { prompt(); return; }
    const s = getState(), f = depositionFile('demo'), today = dayKey(now());
    const defendDone = s.depositionPaid?.['demo:defend'] === today, takeDone = s.depositionPaid?.['demo:take'] === today;
    const roles = depositionRoles(null), rules = depositionRules(getRules());
    const other = DEPOSITION_RULES[rules.id === 'federal' ? 'california' : 'federal'];
    const intro = npc
      ? (npc.id === 'depo_counsel' ? `${roles.counsel.name}, for the plaintiff. Shall we go on the record?` : 'Ready when you are, counselor.')
      : `${introText(f, { defendDone, takeDone })} Rules: ${rules.label}.`;
    showDialogue({
      name: npc ? (typeof npc.name === 'function' ? npc.name() : npc.name) : 'Conference Room — Deposition Practice',
      text: intro,
      choices: npc
        ? [{ label: 'Start a deposition', fn: () => open() }, { label: 'Not now' }]
        : [
          { label: `Defend the witness (object to bad questions)${defendDone ? ' · practice' : ''}`, fn: () => begin('defend') },
          { label: `Take the deposition (ask the questions)${takeDone ? ' · practice' : ''}`, fn: () => begin('take') },
          { label: `Switch to the ${other.label}`, fn: () => { setRules(other.id); open(); } },
          { label: 'Not now' },
        ],
    });
  }

  return { open, resume: prompt, cancel, quit, transcript: () => openTranscript(log, () => {}), get log() { return log; }, active: live, WHO };
}
