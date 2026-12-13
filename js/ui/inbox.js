import { clockText, viewMinute } from '../day.js';

// Delivery is local presentation. No timer advances the account, marks a case
// answered, or holds the player at a desk waiting for a particular message.
const received = new Map();
let run;
let timer;
export function stopDelivery() { clearTimeout(timer); }
export function resetDelivery(cases) {
  for (const item of cases) received.delete('case/' + item.id);
}

export function deliverInbox(inbox, runId) {
  stopDelivery();
  if (run !== runId) { received.clear(); run = runId; }
  const search = inbox.querySelector('input[type=search]');
  const status = inbox.querySelector('[role=status]');
  const fetchAll = inbox.querySelector('#receive-mail');
  const rows = Array.from(inbox.querySelectorAll('.mail-row'));
  const pending = [];
  const key = row => row.dataset.scenario ? 'case/' + row.dataset.scenario : 'task/' + row.dataset.writing;
  function stamp(row) {
    const time = document.createElement('small');
    time.textContent = received.get(key(row));
    row.querySelector('.mail-status').append(time);
    row.classList.add('delivered');
  }
  for (const row of rows) {
    // Chambers mail was already delivered by the firm.
    if (row.dataset.chambers) continue;
    if (received.has(key(row))) stamp(row);
    else {
      pending.push({row, list:row.parentNode});
      row.remove();
    }
  }
  function deliver() {
    const {row,list} = pending.shift();
    received.set(key(row), clockText(viewMinute()));
    stamp(row);
    list.append(row);
    row.classList.add('just-in');
    return row.querySelector('.mail-sender').firstChild.textContent;
  }
  function update(sender) {
    fetchAll.hidden = !pending.length;
    const term = search.value.trim().toLowerCase();
    let matches = 0;
    for (const row of rows) {
      row.hidden = !!term && !row.textContent.toLowerCase().includes(term);
      if (!row.hidden && row.isConnected) matches++;
    }
    status.textContent = term ? matches + (matches === 1 ? ' match' : ' matches')
      : sender ? 'New mail from ' + sender : matches + (matches === 1 ? ' message' : ' messages');
    if (pending.length) status.textContent += ' · ' + pending.length + ' incoming';
  }
  function tick() {
    if (!status.isConnected || inbox.closest('.hidden') || !pending.length) return;
    if (!document.hidden) update(deliver());
    if (pending.length) timer = setTimeout(tick, 2100);
  }
  function receiveAll() {
    stopDelivery();
    while (pending.length) deliver();
    update();
  }
  search.oninput = receiveAll;
  fetchAll.onclick = () => { receiveAll(); search.focus(); };
  // Always provide an actionable message when a folder opens.
  if (pending.length && !rows.some(row => row.isConnected && !row.disabled)) tick();
  else {
    update();
    if (pending.length) timer = setTimeout(tick, 2100);
  }
}
