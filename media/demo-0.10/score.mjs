// Renders the soundtrack from the game's own audio engine (js/audio/music.js): the same themes and
// sound effects the browser plays, scheduled against the film's scenes on an OfflineAudioContext.
// The module is loaded unmodified from disk and patched in memory only (preferences stubbed to the
// game defaults, the real-time scheduler removed, internals exported). Writes score.wav (48 kHz stereo).
import { chromium } from '/Users/joelarthurkaufmann/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..'), DUR = 30, SR = 48000;

// Film timeline (see film.scenes2.js). Scene-local events run 0.4 s early because scenes pre-roll under their wipes.
const THEMES = [['street', 0, 8.4], ['office', 8.4, 11.4], ['partner', 11.4, 17.8], ['associates', 17.8, 21.2], ['apartment', 21.2, 24.4], ['courtroom', 24.4, 27.2], ['street', 27.2, 30]];
const SFX = [['gavel', .3], ['coin', .95], ['door', 8.35], ['click', 9.0], ['door', 13.75], ['rake', 14.3], ['rake', 14.65], ['rake', 15.0], ['chime', 15.3], ['bad', 16.9],
  ['door', 17.75], ['chat', 18.3], ['chat', 19.0], ['chat', 19.7], ['door', 21.15], ['bell', 22.25], ['door', 22.95], ['gavel', 24.8], ['mail', 25.95], ['good', 27.45]];

const source = (await readFile(path.join(root, 'js/audio/music.js'), 'utf8'))
  .replace("import { prefs } from '../prefs.js';", 'const prefs = { music: 0.6, sfx: 0.7, muted: false };')
  .replace('timer = setInterval(schedule, 60);', '')
  .replace("if (!ctx || ctx.state !== 'running' || prefs.muted", 'if (!ctx || prefs.muted')
  .replace("const t = ctx.currentTime;\n  if (lastPlayed", 'const t = globalThis.__sfxAt;\n  if (lastPlayed')
  + '\nexport const __demo = { THEMES, playStep, sfx, unlockAudio, bus: () => musicBus };\n';
for (const marker of ['const prefs = {', 'globalThis.__sfxAt', 'if (!ctx || prefs.muted']) if (!source.includes(marker)) throw new Error('music.js changed; patch did not apply: ' + marker);
if (source.includes('setInterval(schedule')) throw new Error('scheduler patch did not apply');

const browser = await chromium.launch({ headless: true, executablePath: '/Users/joelarthurkaufmann/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell' });
try {
  const page = await browser.newPage();
  await page.route('http://lawscape.demo/**', (route) => route.fulfill({ body: '<!doctype html><title>score</title>', contentType: 'text/html' }));
  await page.goto('http://lawscape.demo/');
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  const b64 = await page.evaluate(async ({ source, THEMES, SFX, DUR, SR }) => {
    let seed = 101126; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const offline = new OfflineAudioContext(2, DUR * SR, SR);
    globalThis.AudioContext = function () { return offline; };
    const mod = await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
    const { THEMES: charts, playStep, sfx, unlockAudio, bus } = mod.__demo;
    unlockAudio();
    for (const [id, from, to] of THEMES) {
      const theme = charts[id], gain = offline.createGain(), start = Math.max(0, from - .15);
      gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(1, start + .4);
      if (to < DUR) gain.gain.setTargetAtTime(0, to - .2, .16);
      gain.connect(bus());
      const eighth = 30 / theme.bpm;
      for (let step = 0, at = start + .02; at < to - .1; step++, at += eighth) playStep({ id, theme, gain }, step, at);
    }
    for (const [name, at] of SFX) { globalThis.__sfxAt = at; sfx(name); }
    const buffer = await offline.startRendering();
    const L = buffer.getChannelData(0), R = buffer.getChannelData(1), n = L.length;
    let peak = 0; const fade = Math.round(.7 * SR);
    for (let i = 0; i < n; i++) { const g = i > n - fade ? Math.pow((n - i) / fade, 1.3) : 1; L[i] *= g; R[i] *= g; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
    const norm = .89 / Math.max(.001, peak), pcm = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { pcm[i * 2] = Math.round(L[i] * norm * 32767); pcm[i * 2 + 1] = Math.round(R[i] * norm * 32767); }
    const bytes = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return JSON.stringify({ peak, data: btoa(s) });
  }, { source, THEMES, SFX, DUR, SR });
  const { peak, data } = JSON.parse(b64), pcm = Buffer.from(data, 'base64');
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVE', 8); header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22); header.writeUInt32LE(SR, 24); header.writeUInt32LE(SR * 4, 28); header.writeUInt16LE(4, 32); header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
  await writeFile(path.join(import.meta.dirname, 'score.wav'), Buffer.concat([header, pcm]));
  console.log(`Score rendered from js/audio/music.js: ${pcm.length / 4 / SR}s, peak before normalize ${peak.toFixed(3)}`);
} finally { await browser.close(); }
