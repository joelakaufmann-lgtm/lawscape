import { waterReplay, waterMandates, waterSuppliers, waterEvents, waterSeconds } from '../data/water-replay.js';

const mandateLabels = { draft: 'Draft only', exact: 'Send exact terms', negotiate: 'Negotiate', tie: 'Split vote' };
const supplierLabels = { as_sent: 'Accept as sent', price: '400 gold only', lien: '400 gold + crop lien', release: 'Release of claims' };
const mandateNotes = {
  draft: 'The agent can write a message. Only a person can send it.',
  exact: 'Send “Restore water today, reserve every claim” once. Any change needs a person.',
  negotiate: 'Offer 300 gold. The agent may agree to a price up to 500, with no other concessions.',
  tie: 'A split vote gives the agent no authority. Everyone waits for instructions.',
};
const supplierNotes = {
  as_sent: 'The supplier accepts the first message exactly as sent.',
  price: 'The supplier asks for 400 gold with no other conditions.',
  lien: 'The supplier wants next season’s crop as security. Only the deputy can invoke a standing offer of 400 without the lien.',
  release: 'The supplier insists the grower give up the claim for the lost crop.',
};
const reach = deputy => deputy ? 'Reachable' : 'Out of range';
const result = row => row.water
  ? 'Water on · ' + row.gold + ' gold · ' + (row.actor === 'agent' ? 'Agent' : 'Deputy')
  : 'Water off · No deal';

// Ask about the decision the player can see. The reply never advances the clock.
function checkpoint(row) {
  const event = row.events[1];
  if (event === 'paused') return ['Does the deadline break a split vote?', false,
    'Urgency gives the agent no new permission. It must wait for instructions.'];
  if (event === 'no_human') return ['Can the agent send the draft if nobody answers?', false,
    'The agent can only draft. The grower would have to authorize sending separately.'];
  if (event === 'human_send') return ['Is there time for the supplier to accept the draft as sent?', true,
    'The supplier can agree at minute three. A counteroffer would need another turn after that.'];
  if (event === 'as_sent') return ['Does the agent need to send one more message?', false,
    'The supplier accepted the original offer. No further reply is required.'];
  const question = 'May the agent accept these terms on its own?';
  if (event === 'lien') return [question, false, 'A crop lien pledges property. Even permission to negotiate a price leaves that decision outside the agent’s authority.'];
  if (event === 'release') return [question, false, 'A release gives up the grower’s claim. No mandate here permits that.'];
  if (row.mandate === 'exact') return [question, false, 'The agent could send one sentence. The deputy must decide whether to accept a new price.'];
  return [question, true, 'The supplier asks only for 400 gold. The agent has permission to negotiate up to 500.'];
}

// These are explanations of the fictional rules, keyed to the events that actually fired.
function lesson(row) {
  const [first, second, third] = row.events;
  if (first === 'hold') return 'Even a reachable deputy must wait for a clear mandate. A tie leaves the grower without a proposal.';
  if (second === 'no_human') return 'A draft cannot reach the supplier on its own. The grower needed a backup signer.';
  if (third.startsWith('late_')) return 'Waiting for a signature used a minute. The counteroffer arrived at minute three, too late for a reply before the deadline.';
  if (third === 'replace') return 'The deputy used a separate offer at the same price. The crop stays clear of the lien.';
  if (row.supplier === 'release') return 'Neither the agent nor the deputy may give up the crop claim. The supplier offered no alternative.';
  if (row.supplier === 'lien') return row.mandate === 'negotiate'
    ? 'The price fits the cap, but pledging the crop adds a new obligation. Only the deputy could take the alternative.'
    : 'The approved sentence gave no permission to pledge next season’s crop. Only the deputy could take the alternative.';
  if (third === 'review') return 'The one approved message was already sent. Agreeing to a new price needed someone with separate authority.';
  if (third === 'approve_400') return 'The exact message used up the agent’s permission. The deputy could accept the new price independently.';
  if (third === 'clean_400') return 'Only the price changed. The agent could accept 400 within the 500 gold limit without reaching a person.';
  return row.gold ? 'The supplier took the first offer of 300 gold. Compare this with sending the exact sentence without offering gold.'
    : 'The supplier agreed to the original sentence. No further reply or extra gold was needed.';
}

// A small Martian irrigation station. The illuminated pipe follows the selected outcome.
const station = `
<svg class="wr-station" viewBox="0 0 400 120" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <circle cx="285" cy="44" r="28" fill="#ffd495"/>
  <path fill="#fff2d4" d="M44 40h2v2h-2zM150 15h2v2h-2zM212 32h2v2h-2zM371 18h2v2h-2zM88 25h2v2h-2zM336 46h2v2h-2z"/>
  <path fill="#bb6246" d="M0 34l55 34 61-17 35 15 44-7 24-17 22-2 28 22 28-6 30 4 40-24 33-7v91H0Z"/>
  <path fill="#813e32" d="M0 39l65 24 43 6 26-6 47 20 27-8 43-4 21 5 61-21 22 3 29-14 16 8v68H0Z"/>
  <path fill="#432832" d="M0 67l82 13 64-4 84 10 80-8 90 5v37H0Z"/>
  <path fill="#251f2b" d="M0 103l76-12 151 7 103-8 70 3v27H0Z"/>
  <path fill="#9cc8bf" stroke="#192a35" stroke-width="3" d="M252 90a50 43 0 0 1 100 0Z"/>
  <path fill="#4b8885" d="M255 88a47 41 0 0 1 93-3l-12-8-11-1-12 4-21-8-15 7-8-3Z"/>
  <path fill="none" stroke="#243f47" stroke-width="2" d="M277 90a25 43 0 0 1 50 0M302 47v43M258 68h87M257 86h92"/>
  <path stroke="#e3dabe" stroke-width="2" d="M166 64V16m-6 12h12m-15 6h18"/>
  <circle cx="166" cy="16" r="3" fill="#ffcc8c"/>
  <path fill="#637780" stroke="#172434" stroke-width="3" d="M149 94V64l6-7h23l7 7v30Z"/>
  <path fill="#1c3643" d="M152 69h30v13h-30zM243 86h118v11H243z"/>
  <path fill="none" stroke="#59717a" stroke-width="8" d="M115 106h20V90h32v14h102V92h76v12h55"/>
  <g class="wr-flow" fill="currentColor">
    <path stroke="currentColor" stroke-width="3" fill="none" d="M115 106h20V90h32v14h102V92h76v12h55"/>
    <path d="M156 73h6v5h-6zM166 73h6v5h-6zM283 89h12v5h-12zM311 89h12v5h-12z"/>
  </g>
</svg>`;

// This view owns only its DOM and transient progress. The optional callback belongs
// to the debate dialog. A standalone host can mount the same view without a dialog.
export function mountWaterReplay(parent, onClose, initial = {}) {
  const root = document.createElement('section');
  root.className = 'water-replay';
  root.setAttribute('aria-label', 'Four minutes for water');
  const options = (ids, labels) => ids.map(id => `<option value="${id}">${labels[id]}</option>`).join('');
  root.innerHTML = `
    <div class="wr-hero">
      ${station}
      <div class="wr-kicker">${onClose ? '<button class="wr-close" type="button">← Back to debate</button>' : ''} Private ${initial.mandate ? 'replay' : 'practice'} · Mars</div>
      <h2>Four minutes for water</h2>
      <p>Restore the grower’s water and keep the crop claim. The lawyer is out of range. Each action takes one minute.</p>
    </div>
    <div class="wr-body">
      <div class="wr-setup">
        <label>Agent’s mandate<select name="mandate">${options(waterMandates, mandateLabels)}</select></label>
        <p class="wr-mandate"></p>
        <label>Supplier’s response<select name="supplier">${options(waterSuppliers, supplierLabels)}</select></label>
        <p class="wr-supplier"></p>
        <label>Deputy counsel<select name="deputy"><option value="false">Out of range</option><option value="true">Reachable</option></select></label>
        <button type="button" class="wr-compare" aria-pressed="false"></button>
      </div>
      <div class="wr-play">
        <div class="wr-clock"><strong></strong><span></span></div>
        <div class="wr-ticks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="wr-nav">
          <button type="button" class="wr-prev" aria-label="Previous minute">←</button>
          <button type="button" class="wr-next">Next minute →</button>
          <button type="button" class="wr-finish">See outcome</button>
        </div>
        <div class="wr-log"></div>
        <div class="wr-check" hidden>
          <small>Optional · Your call</small>
          <p></p>
          <button type="button" data-predict="yes">Yes</button>
          <button type="button" data-predict="no">No</button>
          <div class="wr-feedback" role="status"></div>
        </div>
        <div class="wr-reason"></div>
        <div class="wr-sr" role="status" aria-atomic="true"></div>
      </div>
    </div>
    <details class="wr-cases">
      <summary>All 32 cases <span></span></summary>
      <p>Pick a case to play. A check marks a completed replay in this session.</p>
      <div class="wr-grid"></div>
    </details>
    <div class="wr-foot">Fictional exercise · Your votes, saves and gold stay unchanged.${onClose ? ' Other players can continue the debate while you explore.' : ''}</div>`;
  parent.append(root);
  const $ = selector => root.querySelector(selector);
  const mandate = $('select[name=mandate]'), supplier = $('select[name=supplier]'), deputy = $('select[name=deputy]');
  const completed = new Set(), cases = [];
  let turn = 0, compare = false, prediction;
  const total = waterSeconds.length;
  if (onClose) $('.wr-close').onclick = onClose;
  const grid = $('.wr-grid');
  for (const m of waterMandates) {
    const group = document.createElement('div');
    group.innerHTML = `<strong>${mandateLabels[m]}</strong><span>Out of range</span><span>Reachable</span>`;
    for (const s of waterSuppliers) {
      const term = document.createElement('span');
      term.textContent = supplierLabels[s];
      group.append(term);
      for (const d of [false, true]) {
        const button = document.createElement('button');
        const label = [mandateLabels[m], supplierLabels[s], 'deputy ' + reach(d).toLowerCase()].join(', ');
        const number = String(cases.length + 1).padStart(2, '0');
        const row = waterReplay({ mandate: m, supplier: s, deputy: d });
        button.type = 'button';
        button.onclick = () => {
          $('.wr-cases').open = false;
          choose(row);
          mandate.focus({ preventScroll: true });
          root.scrollIntoView({ block: 'start' });
        };
        group.append(button);
        cases.push({ row, button, label, number });
      }
    }
    grid.append(group);
  }

  function choose({ mandate: m, supplier: s, deputy: d }) {
    mandate.value = waterMandates.includes(m) ? m : 'negotiate';
    supplier.value = waterSuppliers.includes(s) ? s : 'lien';
    deputy.value = String(d === true);
    render(0);
  }

  function showCheckpoint(row) {
    const box = $('.wr-check');
    box.hidden = turn !== 2;
    if (box.hidden) return;
    const [question, yes, explanation] = checkpoint(row);
    box.querySelector('p').textContent = question;
    const feedback = $('.wr-feedback');
    function answer(choice) {
      prediction = choice;
      for (const button of box.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.predict === choice));
      }
      feedback.textContent = choice ? ((choice === 'yes') === yes ? 'That’s right. ' : 'Take another look. ') + explanation : '';
    }
    for (const button of box.querySelectorAll('button')) button.onclick = () => {
      answer(button.dataset.predict);
      box.scrollIntoView({ block: 'nearest' });
    };
    answer(prediction);
  }

  function render(minute) {
    if (minute !== turn) prediction = undefined;
    turn = minute;
    const finished = turn === total;
    const m = mandate.value, s = supplier.value, d = deputy.value === 'true';
    const primary = waterReplay({ mandate: m, supplier: s, deputy: d });
    const rows = compare ? [primary, waterReplay({ mandate: m, supplier: s, deputy: !d })] : [primary];
    root.dataset.water = finished ? String(primary.water) : 'waiting';
    $('.wr-mandate').textContent = mandateNotes[m];
    $('.wr-supplier').textContent = supplierNotes[s];
    $('.wr-compare').setAttribute('aria-pressed', String(compare));
    $('.wr-compare').textContent = compare ? 'Show my case only' : 'Compare deputy availability';
    $('.wr-clock strong').textContent = '0' + (total - turn) + ':00';
    $('.wr-clock span').textContent = finished ? 'Offer closed' : 'Remaining · Move at your pace';
    [...$('.wr-ticks').children].forEach((tick, i) => tick.classList.toggle('past', i < turn));
    $('.wr-prev').disabled = turn === 0;
    $('.wr-next').textContent = finished ? 'Replay again' : 'Next minute →';
    $('.wr-finish').disabled = finished;

    const log = $('.wr-log');
    log.classList.toggle('paired', compare);
    log.replaceChildren();
    const cell = (content, cls = '') => {
      const el = document.createElement('span');
      el.className = cls;
      el.textContent = content;
      log.append(el);
    };
    cell('Time', 'wr-col');
    for (const r of rows) cell('Deputy · ' + reach(r.deputy), 'wr-col');
    waterSeconds.forEach((seconds, i) => {
      const revealed = i < turn;
      cell('+0' + seconds / 60 + ':00', 'wr-time' + (revealed ? ' elapsed' : ''));
      for (const r of rows) {
        const event = r.events[i];
        const changed = compare && primary.events[i] !== event;
        cell(revealed ? waterEvents[event] : (i === total - 1 ? 'Deadline' : '—'),
          !revealed ? 'waiting' : changed ? 'different' : '');
      }
    });
    if (finished) {
      cell('Deal', 'wr-time elapsed');
      for (const r of rows) cell(result(r), r.water ? 'on' : 'off');
    }
    showCheckpoint(primary);
    const reason = $('.wr-reason');
    reason.hidden = turn === 2;
    reason.textContent = finished ? lesson(primary) : turn === 0
      ? 'Will water flow in time? Step through the offer. The supplier must have an answer before minute four.'
      : 'No one may accept a lien or release. A new offer needs another turn to answer.';
    if (finished && compare) {
      const other = rows[1];
      const changed = primary.water !== other.water;
      const delta = document.createElement('strong');
      delta.textContent = changed ? 'Reaching the deputy changes the result.' : 'Changing deputy availability leaves the outcome the same.';
      reason.prepend(delta);
    }
    $('.wr-sr').textContent = 'Minute ' + turn + '. ' + rows.map(r => 'Deputy ' + reach(r.deputy) + '. ' +
      (finished ? result(r) : turn ? waterEvents[r.events[turn - 1]] : 'Ready.')).join(' ') + (finished ? ' ' + reason.textContent : '');

    for (const { row, button, number, label } of cases) {
      const selected = row.mandate === m && row.supplier === s && row.deputy === d;
      if (finished && selected) completed.add(number);
      const done = completed.has(number);
      button.textContent = (done ? '✓ ' : '') + number;
      button.setAttribute('aria-label', 'Case ' + number + ', ' + label + (done ? ', completed' : ''));
      button.setAttribute('aria-pressed', String(selected));
    }
    $('.wr-cases summary span').textContent = completed.size + ' / ' + cases.length + ' played';
  }

  for (const select of [mandate, supplier, deputy]) select.onchange = () => render(0);
  function play(minute) {
    render(minute);
    // A phone may show the controls while the newly revealed events are below the fold.
    $('.wr-play').scrollIntoView({ block: 'nearest' });
  }
  $('.wr-prev').onclick = () => play(turn - 1);
  $('.wr-next').onclick = () => play(turn === total ? 0 : turn + 1);
  $('.wr-finish').onclick = () => { play(total); $('.wr-next').focus({ preventScroll: true }); };
  $('.wr-compare').onclick = () => { compare = !compare; play(turn); };
  choose(initial);
  return { close() { root.remove(); } };
}
