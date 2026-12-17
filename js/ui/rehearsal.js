import { US_BENCH } from '../data/court.js';
import { prefs } from '../prefs.js';
import { paintAvatar } from './bench.js';

// Reuse the game's portrait art. No player, session or answer data crosses the
// frame boundary. The simulator also works directly from a file:// checkout.
function portraits() {
  const canvas = document.createElement('canvas');
  return Object.fromEntries(US_BENCH.map(({ justiceId, look }) => {
    paintAvatar(canvas, look, true, 5);
    return [justiceId, canvas.toDataURL()];
  }));
}

export function openRehearsal({ mode, muted, fromDesk, onClose }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'argument arg-rehearsal';
  dialog.setAttribute('aria-labelledby', 'rehearsal-heading');
  dialog.innerHTML = `
    <header>
      <div><small class="arg-rubric">Supreme Court of Mars</small>
      <h1 id="rehearsal-heading">Simulated oral argument</h1></div>
      <span>Private practice</span>
      <button type="button" data-back-desk>← ${fromDesk ? 'Back to desk' : 'Return to court'}</button>
    </header>
    <iframe title="Ask Supreme Court 0.3.1 oral argument simulator" referrerpolicy="no-referrer"></iframe>`;
  const frame = dialog.querySelector('iframe');
  const back = dialog.querySelector('button');
  const url = new URL('assets/mars/rehearsal/index.html', document.baseURI);
  url.searchParams.set('mode', mode);
  if (muted || !prefs.voices) url.searchParams.set('muted', '1');
  frame.src = url.href;
  // Chromium assigns opaque origins to local files. Check the sender window
  // in both directions, including there. Only public artwork is sent.
  const target = url.protocol === 'file:' ? '*' : url.origin;
  let ready = false;
  const art = portraits();
  function close(returnToPlay = false) {
    if (!dialog.isConnected) return;
    window.removeEventListener('message', receive);
    dialog.close();
    dialog.remove();
    onClose(returnToPlay);
  }
  function receive(event) {
    if (event.source !== frame.contentWindow || (target !== '*' && event.origin !== target)) return;
    if (event.data === 'rehearsal:ready') {
      ready = true;
      frame.contentWindow.postMessage({ type: 'rehearsal:portraits', art }, target);
    }
    if (event.data === 'rehearsal:exit') close(true);
    if (event.data === 'rehearsal:loading') ready = false;
  }
  function askToLeave(event) {
    event.preventDefault();
    if (ready) frame.contentWindow.postMessage('rehearsal:leave', target);
    else close(true);
  }
  back.onclick = askToLeave;
  dialog.oncancel = askToLeave;
  dialog.onkeydown = event => event.stopPropagation();
  window.addEventListener('message', receive);
  document.body.append(dialog);
  dialog.showModal();
  return close;
}
