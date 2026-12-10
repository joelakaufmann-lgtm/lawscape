// Deposition practice panel: a chat-style transcript where each answer types
// itself out, with the objection or question buttons underneath. Rules live in
// js/deposition.js; this file only renders and routes clicks.

import { OBJECTIONS, OBJECTION_KEYS } from '../data/deposition.js';
import { depositionFile, currentQuestion, defendTurn, takeTurn, resolveObjection, depositionSummary } from '../deposition.js';

const WHO = {
  examiner: 'Opposing counsel',
  defender: 'Opposing counsel',
  witness: 'Witness',
  you: 'You',
  note: 'For the record',
};
const TYPE_MS = 26;

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function mountDeposition(body, { session: initial, onClose, onSound = () => {} }) {
  let session = initial;
  let alive = true, typing = null;
  const file = depositionFile(session.id);
  const who = session.mode === 'defend' ? file.defend : file.take;
  body.innerHTML = `
    <div class="sidebar-banner depo-banner"><span class="sidebar-mode">PRACTICE PREVIEW · NO GOLD, NO ETHICS</span>
      <h2>${esc(file.caption)}</h2><p>${esc(file.summary)}</p>
      <details class="depo-file"><summary>The file (${file.file.length} exhibits)</summary><ol>${file.file.map((line) => `<li>${esc(line)}</li>`).join('')}</ol></details>
      <p class="depo-roles"><strong>Witness:</strong> ${esc(who.witness.name)}, ${esc(who.witness.role)} · <strong>Opposing counsel:</strong> ${esc(session.mode === 'defend' ? who.examiner : who.defender)}</p>
    </div>
    <section class="depo-court" aria-live="polite">
      <div class="holmes-transcript depo-transcript" id="depo-transcript"></div>
      <div class="depo-prompt" id="depo-prompt"></div>
      <div class="sidebar-compose-actions depo-actions" id="depo-actions"></div>
      <p class="holmes-disclaimer">A scripted exercise with one fictional file. Nothing here is legal advice, and no AI is connected: opposing counsel and the witness follow a script. Live opponents, more files and scoring are roadmap work.</p>
    </section>`;
  const transcript = body.querySelector('#depo-transcript');
  const prompt = body.querySelector('#depo-prompt');
  const actions = body.querySelector('#depo-actions');
  let shown = 0;

  function bubble(entry) {
    const el = document.createElement('blockquote');
    el.className = `depo-${entry.who}`;
    el.innerHTML = `<span>${esc(WHO[entry.who])}</span><p></p>`;
    transcript.appendChild(el);
    return el.querySelector('p');
  }

  // Reveal the new transcript entries one after another; witness and counsel
  // lines type themselves out, notes appear whole. Clicking skips to the end.
  function reveal(done) {
    const queue = session.transcript.slice(shown);
    shown = session.transcript.length;
    actions.innerHTML = '';
    const step = () => {
      if (!alive) return;
      const entry = queue.shift();
      if (!entry) { typing = null; done(); return; }
      const p = bubble(entry);
      transcript.scrollTop = transcript.scrollHeight;
      if (entry.who === 'note' || entry.who === 'you') { p.textContent = entry.text; step(); return; }
      let i = 0;
      p.classList.add('depo-typing');
      const finish = () => { clearInterval(typing); p.textContent = entry.text; p.classList.remove('depo-typing'); step(); };
      typing = setInterval(() => {
        i += 1; p.textContent = entry.text.slice(0, i); transcript.scrollTop = transcript.scrollHeight;
        if (i >= entry.text.length) finish();
      }, TYPE_MS);
      transcript.onclick = () => { if (typing) finish(); };
    };
    step();
  }

  function button(label, fn, title = '') {
    const el = document.createElement('button');
    el.type = 'button'; el.textContent = label; if (title) el.title = title;
    el.onclick = fn;
    actions.appendChild(el);
    return el;
  }

  function render() {
    if (!alive) return;
    actions.innerHTML = '';
    if (session.done) {
      const { lines, verdict } = depositionSummary(session);
      prompt.innerHTML = `<h3>Off the record.</h3><p class="depo-verdict">${esc(verdict)}</p><ul>${lines.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>`;
      button('Close the file', () => onClose());
      return;
    }
    const question = currentQuestion(session);
    if (session.mode === 'defend') {
      prompt.innerHTML = `<h3>Question ${session.turn + 1} of ${file.defend.turns.length}</h3><blockquote class="depo-live"><span>${esc(who.examiner)}</span><p>${esc(question.q)}</p></blockquote><p class="depo-hint">Object now, briefly, or let the witness answer.</p>`;
      for (const key of OBJECTION_KEYS) button(OBJECTIONS[key].label, () => play(defendTurn(session, key)), OBJECTIONS[key].note);
      const none = button('No objection — let the witness answer', () => play(defendTurn(session, 'none')));
      none.classList.add('depo-none');
      return;
    }
    if (session.pending) {
      prompt.innerHTML = `<h3>${esc(who.defender)} objects: ${esc(OBJECTIONS[session.pending.flaw].short)}</h3><p class="depo-hint">${esc(OBJECTIONS[session.pending.flaw].note)}</p>`;
      button('Withdraw and rephrase', () => play(resolveObjection(session, 'withdraw')));
      button(session.pending.flaw === 'privilege' ? 'Insist on an answer' : 'Proceed — the witness may answer', () => play(resolveObjection(session, 'proceed')));
      return;
    }
    prompt.innerHTML = `<h3>Topic ${session.turn + 1} of ${file.take.topics.length}: ${esc(question.topic)}</h3><p class="depo-hint">Choose the question you put to the witness.</p>`;
    for (const option of question.options) button(option.text, () => play(takeTurn(session, option.index)));
  }

  function play(outcome) {
    session = outcome.session;
    if (outcome.objection || outcome.result === 'correct' || outcome.result === 'wrong') onSound('gavel');
    prompt.innerHTML = '';
    reveal(render);
  }

  reveal(render);
  return { close() { alive = false; clearInterval(typing); }, get session() { return session; } };
}
