import { speakDialogue, dismissSpeech } from './speech.js';
// Dialogue box: speaker + text + choice buttons. The same component drives
// interviews, task offers, shops entry points, and flavor conversations.

const $ = (id) => document.getElementById(id);

let dispose;
function resetPanel(){
  const close=dispose;
  dispose=null;
  close?.();
  const panel=$('dialogue');
  panel.querySelector('.table-actions')?.remove();
  dismissSpeech('dialogue');
  delete panel.dataset.speaking;
  delete panel.dataset.table;
  delete panel.dataset.feedback;
}
export function showDialogue({ name, text, choices = [], onClose }) {
  resetPanel();
  dispose=onClose;
  delete $('dialogue').dataset.feedback;
  delete $('dialogue').dataset.justice;
  $('dialogue-name').textContent = name;
  if(speakDialogue(name,text))$('dialogue').dataset.speaking='true';
  $('dialogue-text').textContent = text;
  const wrap = $('dialogue-choices');
  wrap.innerHTML = '';
  const all = choices.length ? choices : [{ label: 'Goodbye', fn: hideDialogue }];
  for (const c of all) {
    const btn = document.createElement('button');
    btn.textContent = c.label;
    btn.onclick = () => {
      hideDialogue();
      if (c.fn) c.fn();
    };
    wrap.appendChild(btn);
  }
  $('dialogue').classList.remove('hidden');
}

export function hideDialogue() {
  resetPanel();
  delete $('dialogue').dataset.justice;
  $('dialogue').classList.add('hidden');
  hideDialogueTimer();
}

// The deposition clock under the question: `fraction` of the time left (1 → 0).
export function showDialogueTimer(fraction) {
  const timer = $('dialogue-timer');
  if (!timer) return;
  timer.classList.remove('hidden');
  timer.classList.toggle('urgent', fraction <= 0.25);
  $('dialogue-timer-bar').style.width = `${Math.max(0, Math.min(1, fraction)) * 100}%`;
}
export function hideDialogueTimer() {
  const timer = $('dialogue-timer');
  if (!timer) return;
  timer.classList.add('hidden');
  timer.classList.remove('urgent');
}

export function dialogueOpen() {
  return !$('dialogue').classList.contains('hidden');
}
