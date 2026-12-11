// The LQ Globe panel: frames the live LQ-globe-game page (GitHub Pages,
// Apache-2.0, by the same author) inside a <dialog>. Arcade mode keeps the
// globe from making third-party calls from the player's browser. Nothing from
// LawScape is sent to it (no referrer); its "find lq" progress lives in its
// own storage. No sandbox attribute: the page needs scripts and its own origin,
// and that pair is no sandbox at all, only a console warning.
export const LQ_GLOBE_URL = 'https://joelakaufmann-lgtm.github.io/LQ-globe-game/?arcade=1';
export const LQ_GLOBE_HOME = 'https://joelakaufmann-lgtm.github.io/LQ-globe-game/';

export function showLQGlobe({ terminal = false, onOpen, onClose } = {}) {
  const dialog = document.getElementById('lq-globe');
  if (!dialog || dialog.open) return;
  const frame = dialog.querySelector('iframe');
  const status = dialog.querySelector('[data-status]');
  const hint = dialog.querySelector('[data-hint]');
  hint.classList.toggle('lq-globe-hint-strong', terminal);
  let loaded = false;
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  status.textContent = offline ? 'The globe needs the internet. Try again when you are back online.' : 'Connecting to the globe…';
  const slow = setTimeout(() => { if (!loaded) status.textContent = 'Still loading. The globe is a 1.5 MB page; if it stays dark, open it in a new tab.'; }, 9000);
  frame.onload = () => { loaded = true; status.textContent = terminal
    ? 'Terminal ready: click the globe, press D, then type find lq in <city>.'
    : 'Live. Drag to spin, scroll to zoom, press D for the Discovery Terminal.'; };
  frame.src = LQ_GLOBE_URL;
  const finish = () => { clearTimeout(slow); frame.onload = null; frame.src = 'about:blank'; onClose?.(); };
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclose = finish;
  dialog.showModal();
  onOpen?.();
}
