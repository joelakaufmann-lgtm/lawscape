// Solo, class and firm chat share a short in-memory log and a one-line input.
import { downloadChat } from './chat-export.js';
import { sanitizeChat } from '../online/protocol.js';
import { officialOpinion } from '../data/justice-sources.js';

const $ = (id) => document.getElementById(id);
const MAX_LINES = 60;
const lines = [];

function render() {
  const log = $('chat-log');
  if (!log) return;
  if ($('save-chat')) $('save-chat').disabled = !lines.length;
  log.replaceChildren(...lines.map((line) => {
    const row = document.createElement('p');
    if (line.system) { row.className = 'chat-system'; row.textContent = line.text; return row; }
    const who = document.createElement('b');
    who.textContent = `${line.name}: `;
    if (line.mine) who.className = 'chat-mine';
    row.append(who, document.createTextNode(line.text));
    for(const source of [line.source,...line.references]){
      if(!officialOpinion(source?.url))continue;
      const link=document.createElement('a');
      link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';
      link.textContent=source.short+' · '+source.credit+' · '+source.pin+' ↗';
      row.append(' ',link);
    }
    return row;
  }));
  log.scrollTop = log.scrollHeight;
}

export function chatLine({ name, text, mine = false, source=null, references=[] }) {
  lines.push({ name, text, mine, source, references });
  if (lines.length > MAX_LINES) lines.shift();
  render();
}

export function chatNotice(text) {
  lines.push({ system: true, text });
  if (lines.length > MAX_LINES) lines.shift();
  render();
}

// Keep the receipt visible while typing and over the travel picker. Several
// different rewards in one message should each get their own confirmation.
export function chatReward(result) {
  const amount = result.alreadyClaimed || result.gold;
  const heading = result.alreadyClaimed ? 'Already claimed' : 'Motion granted';
  const detail = result.alreadyClaimed ? amount.toLocaleString() + ' gold · Once per save'
    : amount ? '+' + amount.toLocaleString() + ' gold'
    : result.teleport ? 'Instant teleport unlocked'
    : result.id === 'broom' ? 'Flying Broom · 4× speed outdoors'
    : 'Wizard Hat equipped';
  chatNotice(heading + ' · ' + detail + (result.teleport ? ' · Choose a destination in Travel' : ''));

  const stack = $('chat-rewards');
  const key = String(amount || result.id || 'teleport');
  for (const row of stack.children) {
    if (row.dataset.reward === key) row.remove();
  }
  const row = document.createElement('div');
  row.dataset.reward = key;
  if (result.alreadyClaimed) row.className = 'claimed';
  const title = document.createElement('strong');
  title.textContent = heading;
  row.append(title, document.createTextNode(detail));
  stack.append(row);
  setTimeout(() => row.remove(), 4200);
}

export function showChat(mode) {
  const chat = $('chat'), input = $('chat-input');
  if (!mode || mode !== chat.dataset.mode) {
    $('chat-rewards').replaceChildren();
    input.blur();
    input.value = '';
    lines.length = 0;
    render();
  }
  chat.classList.toggle('hidden', !mode);
  chat.dataset.mode = mode || '';
  if (!mode) return;
  const label = { solo: 'Solo chat', class: 'Class discussion', room: 'Room chat' }[mode];
  chat.setAttribute('aria-label', label);
  input.placeholder = mode === 'room' ? 'Press Enter to chat with this room' : label;
}

export function chatFocused() { return document.activeElement === $('chat-input'); }
export function focusChat() { $('chat-input')?.focus(); }

// `send(text)` returns false when the line could not be sent (offline).
export function mountChat(send) {
  const form = $('chat-form'), input = $('chat-input');
  $('save-chat').onclick = () => downloadChat($('chat').getAttribute('aria-label'), lines);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = sanitizeChat(input.value);
    if (!text) { input.blur(); return; }
    if (send(text) !== false) input.value = '';
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation(); // typing never moves the attorney
    if (event.key === 'Escape') input.blur();
  });
}
