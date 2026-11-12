// Chat bar for the online firm: a short log above a one-line input, bottom
// left of the screen. Lines reach only the attorneys in the same room and are
// not stored anywhere; the log is this browser's memory of the session.

const $ = (id) => document.getElementById(id);
const MAX_LINES = 60;
const lines = [];
let onSend = null;

function render() {
  const log = $('chat-log');
  if (!log) return;
  log.replaceChildren(...lines.map((line) => {
    const row = document.createElement('p');
    if (line.system) { row.className = 'chat-system'; row.textContent = line.text; return row; }
    const who = document.createElement('b');
    who.textContent = `${line.name}: `;
    if (line.mine) who.className = 'chat-mine';
    row.append(who, document.createTextNode(line.text));
    return row;
  }));
  log.scrollTop = log.scrollHeight;
}

export function chatLine({ name, text, mine = false }) {
  lines.push({ name, text, mine });
  if (lines.length > MAX_LINES) lines.shift();
  render();
}

export function chatNotice(text) {
  lines.push({ system: true, text });
  if (lines.length > MAX_LINES) lines.shift();
  render();
}

export function showChat(visible) {
  $('chat')?.classList.toggle('hidden', !visible);
  if (!visible) { lines.length = 0; render(); }
}

export function chatFocused() { return document.activeElement === $('chat-input'); }
export function focusChat() { $('chat-input')?.focus(); }

// `send(text)` returns false when the line could not be sent (offline).
export function mountChat(send) {
  onSend = send;
  const form = $('chat-form'), input = $('chat-input');
  if (!form || form.dataset.ready) return;
  form.dataset.ready = '1';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.replace(/\s+/g, ' ').trim();
    if (!text) { input.blur(); return; }
    if (onSend && onSend(text) !== false) input.value = '';
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation(); // typing never moves the attorney
    if (event.key === 'Escape') input.blur();
  });
}
