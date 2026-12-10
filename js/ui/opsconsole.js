// The Data Center's operations console. Streams LawScape's own source, module
// by module, onto a terminal: a typewriter down the code pane, a side column
// of live numbers, and a link to the same file on GitHub.

import { splitBundle, orderModules, tokenizeLine, moduleStats, githubUrl, MODULE_NOTES, BUNDLE_PATH, GITHUB_REPO } from '../ops-console.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = (line) => tokenizeLine(line).map(({ t, s }) => (t === 'txt' ? esc(s) : `<i class="ops-${t}">${esc(s)}</i>`)).join('');

export function mountOpsConsole(body, { fetchText = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); }), uptimeSince = Date.now() } = {}) {
  body.innerHTML = `<div class="ops-shell">
    <div class="ops-top"><span class="ops-dot"></span><span id="ops-title">JURIS DATA CENTER · OPERATIONS CONSOLE</span><span id="ops-clock" class="ops-dim"></span></div>
    <div class="ops-main">
      <div class="ops-code" id="ops-code" tabindex="0" aria-live="off"><div class="ops-boot">Reading <b>${esc(BUNDLE_PATH)}</b>…</div></div>
      <aside class="ops-side">
        <h4>Module</h4><p id="ops-module" class="ops-path">—</p><p id="ops-note" class="ops-dim"></p>
        <h4>Numbers</h4><dl id="ops-stats"></dl>
        <h4>Stream</h4><p class="ops-dim">← → change module · Space pauses · the code you see is the code running this room.</p>
        <p class="ops-links"><a id="ops-github" href="${GITHUB_REPO}" target="_blank" rel="noopener noreferrer">Open this file on GitHub ↗</a><a href="${GITHUB_REPO}" target="_blank" rel="noopener noreferrer">${esc(GITHUB_REPO.replace('https://', ''))} ↗</a></p>
      </aside>
    </div>
    <div class="ops-bottom"><span id="ops-status">booting</span><span id="ops-progress" class="ops-dim"></span></div>
  </div>`;
  const $ = (id) => body.querySelector(`#${id}`);
  const code = $('ops-code');
  let modules = [], index = 0, line = 0, paused = false, raf = 0, timer = 0, alive = true, hold = 0;

  function setModule(i) {
    index = (i + modules.length) % modules.length; line = 0; hold = 0;
    const module = modules[index];
    code.innerHTML = '';
    $('ops-module').textContent = module.path;
    $('ops-note').textContent = MODULE_NOTES[module.path] || 'one of the modules in this build';
    const stats = moduleStats(module);
    $('ops-stats').innerHTML = Object.entries({ lines: stats.lines, bytes: stats.bytes.toLocaleString(), 'functions': stats.functions, comments: stats.comments, exports: stats.exports }).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('ops-github').href = githubUrl(module.path);
    $('ops-status').textContent = `streaming ${index + 1}/${modules.length}`;
  }
  function tick() {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    if (paused || !modules.length) return;
    const module = modules[index];
    if (line >= module.lines.length) {
      if (++hold > 150) setModule(index + 1); // linger ~2.5 s at the end of a file
      return;
    }
    const burst = 2 + Math.floor(Math.random() * 3);
    const frag = document.createDocumentFragment();
    for (let k = 0; k < burst && line < module.lines.length; k++, line++) {
      const row = document.createElement('div');
      row.className = 'ops-line';
      row.innerHTML = `<span class="ops-n">${line + 1}</span>${html(module.lines[line]) || ' '}`;
      frag.appendChild(row);
    }
    code.appendChild(frag);
    while (code.childElementCount > 400) code.removeChild(code.firstChild);
    code.scrollTop = code.scrollHeight;
    $('ops-progress').textContent = `${Math.min(line, module.lines.length)} / ${module.lines.length} lines`;
  }
  function onKey(event) {
    if (event.key === 'ArrowRight') { setModule(index + 1); event.preventDefault(); }
    else if (event.key === 'ArrowLeft') { setModule(index - 1); event.preventDefault(); }
    else if (event.key === ' ') { paused = !paused; $('ops-status').textContent = paused ? 'paused' : `streaming ${index + 1}/${modules.length}`; event.preventDefault(); }
  }
  document.addEventListener('keydown', onKey, true);
  code.addEventListener('click', () => { paused = !paused; $('ops-status').textContent = paused ? 'paused' : `streaming ${index + 1}/${modules.length}`; });
  timer = setInterval(() => {
    const up = Math.floor((Date.now() - uptimeSince) / 1000);
    $('ops-clock').textContent = `up ${String(Math.floor(up / 3600)).padStart(2, '0')}:${String(Math.floor(up / 60) % 60).padStart(2, '0')}:${String(up % 60).padStart(2, '0')} · ${new Date().toISOString().slice(11, 19)}Z`;
  }, 1000);

  fetchText(BUNDLE_PATH).then((text) => {
    if (!alive) return;
    modules = orderModules(splitBundle(text));
    if (!modules.length) throw new Error('empty bundle');
    setModule(0);
    raf = requestAnimationFrame(tick);
  }).catch((err) => {
    code.innerHTML = `<div class="ops-boot">The console cannot read its own source right now (${esc(err.message || err)}). The code is on GitHub: <a href="${GITHUB_REPO}" target="_blank" rel="noopener noreferrer">${esc(GITHUB_REPO)}</a></div>`;
    $('ops-status').textContent = 'offline';
  });

  return {
    stop() { alive = false; cancelAnimationFrame(raf); clearInterval(timer); document.removeEventListener('keydown', onKey, true); },
    next: () => setModule(index + 1),
    get module() { return modules[index]?.path || null; },
  };
}
