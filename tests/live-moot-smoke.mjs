// Optional browser check against isolated local Wrangler with DEV_IDENTITY_EMAIL.
// Set REHEARSAL_PORT, PLAYWRIGHT_PATH and CHROME_PATH as in rehearsal-online-smoke.mjs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const port = Number(process.env.REHEARSAL_PORT || 8787);
assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
const base = 'http://127.0.0.1:' + port;
const output = 'output/rehearsal';
await mkdir(output, { recursive: true });
const launch = () => chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--mute-audio'] });
const browser = await launch();
const requests = [], frames = [], errors = [], accounts = [];
const answer = 'The record is complete.';
const draft = 'unfinished-lectern-draft-70926';
const followup = 'What legal issue, if any, remains for the lower court to resolve?';
const deviceVoice = process.env.MOOT_DEVICE_VOICE === '1';
// Chrome shares the speech queue across tabs. Give each player a separate
// browser process for the device check, as on two different machines.
const spectator = deviceVoice ? await launch() : browser;

async function player(name, client = browser) {
  const page = await client.newPage({ reducedMotion: name === 'Morgan Page' ? 'no-preference' : 'reduce', viewport: { width: 1380, height: 900 } });
  if (deviceVoice) page.on('console', event => {
    if (event.text().startsWith('Bench voice')) console.log(name,event.text());
  });
  page.setDefaultTimeout(15000);
  const query = 'dev_email=' + encodeURIComponent(name.replaceAll(' ', '') + '-' + Date.now() + '@example.com');
  accounts.push(query);
  const response = await page.request.post(base + '/api/account/act?' + query, { data: {
    clientId: 'moot-' + Date.now(), seq: 1, action: { type: 'create_character', name },
  } });
  assert.equal(response.status(), 200);
  assert.ok((await response.json()).ok);
  page.on('pageerror', err => errors.push(name + ' ' + err.message));
  page.on('request', req => requests.push(req.url() + ' ' + req.postData()));
  page.on('websocket', ws => {
    for (const type of ['framesent', 'framereceived']) {
      ws.on(type, frame => frames.push({ name, type, text: String(frame.payload) }));
    }
  });
  await page.addInitScript(useDevice => {
    const log = window.mootAudio = { clips: [], speech: [], finished: [] };
    // Count real decoding/playback of the bundled excerpt, including detached Audio objects.
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      this.addEventListener('playing', () => {
        if (this.currentSrc.endsWith('/25-246-460.mp3') && !this.muted && this.volume > 0) log.clips.push(this);
      }, { once: true });
      return play.apply(this, args);
    };
    if (useDevice) {
      const speak = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = line => {
        line.addEventListener('error', e => console.log('Bench voice error',e.error));
        line.addEventListener('end', () => log.finished.push(line.text));
        if (line.volume > 0 && line.text.trim()) line.addEventListener('start', () => log.speech.push(line.text));
        speak(line);
      };
      return;
    }
    // No device voice or remote synthesis is needed to inspect the speech queue.
    window.SpeechSynthesisUtterance ??= class {
      constructor(text) { this.text = text; this.volume = 1; }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: Object.assign(new EventTarget(), {
      getVoices: () => [], cancel() {},
      speak(line) {
        if (line.volume > 0 && line.text.trim()) log.speech.push(line.text);
        queueMicrotask(() => line.onend?.());
      },
    }) });
  }, deviceVoice);
  await page.goto(base + '/game?online=1&' + query);
  await page.waitForFunction(() => window.LS?.inGame && window.LS.online?.status === 'online');
  for (const zone of ['hallway', 'lobby', 'street', 'great_hall']) {
    assert.equal(await page.evaluate(async id => {
      await window.LS.enterZone(id);
      return window.LS.zone.id;
    }, zone), zone);
  }
  await page.locator('[data-station="court_information"]').click();
  await page.locator('[data-live-moot]').waitFor();
  return page;
}

const room = page => page.evaluate(() => window.LS.online.room.moot);
const shot = (page, name) => page.screenshot({ path: output + '/live-' + name + '.png' });
const prompt = page => page.locator('[data-moot-question]');
const canvas = page => page.locator('.live-moot canvas');
const readings = page => page.evaluate(text => window.mootAudio.speech.filter(s => s === text).length, followup);
async function bench(page, pid, speaker) {
  await page.locator('.live-moot canvas[data-speaker="' + speaker + '"]:not([data-lectern=""])').waitFor();
  assert.equal(await canvas(page).getAttribute('data-lectern'), pid);
  assert.doesNotMatch(await page.locator('.live-moot').innerText(), /one caveat/i);
}
async function heard(page, count) {
  await page.waitForFunction(({ text, count }) => window.mootAudio.speech.filter(s => s === text).length >= count,
    { text: followup, count }).catch(async e => {
      console.log(await page.locator('[data-moot-sound]').textContent());
      throw e;
    });
  assert.equal(await readings(page), count);
  if (deviceVoice) await page.waitForFunction(({text,count}) =>
    window.mootAudio.finished.filter(s => s === text).length >= count, {text:followup,count});
}

try {
  const a = await player('Morgan Page'), b = await player('Alex Rivera',spectator);
  const observer = 'Taylor Lane';
  const c = deviceVoice ? null : await player(observer);
  const pid = await a.evaluate(() => window.LS.online.room.me.pid);
  const field = a.locator('[data-moot-draft]');
  const watch = b.locator('[data-live-moot]');
  assert.equal(await watch.innerText(), 'Host live argument');
  await a.locator('[data-live-moot]').click();
  await a.locator('.live-moot [data-moot-start]:enabled').waitFor();
  await shot(a, 'setup');
  await a.locator('[data-moot-start]').click();
  await bench(a, pid, 'scj-109');
  assert.deepEqual(await a.evaluate(() => window.LS.state.pos),{x:12,y:6});
  const initial = await room(a);
  assert.deepEqual([initial.docket, initial.turn, initial.advocate, initial.rev], ['25-246', 460, 2, 0]);
  assert.match(await prompt(a).innerText(), /sending the case back/);
  await field.fill(answer);
  await watch.filter({ hasText: 'Watch live' }).waitFor();
  assert.ok(await b.locator('dialog.argument [data-start]').isDisabled());
  assert.equal((await room(b)).inputs, undefined);
  await watch.click();
  await bench(b, pid, 'scj-109');
  assert.deepEqual(await b.evaluate(() => window.LS.state.pos),{x:10,y:17});
  await a.waitForFunction(() => window.LS.online.room.moot?.watchers.length === 1);
  for (const page of [a, b]) {
    await page.waitForFunction(() => window.mootAudio.clips.length > 0);
    assert.equal(await page.evaluate(() => window.mootAudio.clips.length), 1);
  }
  assert.equal(await prompt(b).innerText(), await prompt(a).innerText());
  assert.ok(!await b.locator('[data-moot-draft]').isVisible());
  assert.ok(!await b.locator('[data-moot-submit]').isVisible());
  assert.equal(await field.inputValue(), answer);
  assert.ok(await field.evaluate(el => document.activeElement === el), 'Audience join interrupted typing');
  assert.ok(!frames.some(f => f.text.includes(answer)), 'Unsubmitted draft reached the room');
  await shot(a, 'host');
  console.log('Both clients played the recorded question once. Counsel kept the private draft and focus.');

  await a.locator('[data-moot-submit]').click();
  for (const page of [a, b]) {
    await bench(page, pid, 'scj-110');
    assert.ok((await prompt(page).innerText()).includes(followup));
    assert.ok((await page.locator('[data-moot-history]').textContent()).includes(answer));
    assert.equal((await room(page)).rev, 1);
    await heard(page, 1);
    assert.ok(await page.evaluate(() => window.mootAudio.clips.every(c => c.paused)));
  }
  assert.equal(frames.filter(f => f.type === 'framesent' && f.text.includes(answer)).length, 1);
  await b.locator('[data-moot-replay]').filter({hasText:'Replay'}).waitFor();
  await b.locator('[data-moot-replay]').click();
  await heard(b, 2);
  if (c) {
    assert.ok(!frames.some(f => f.name === observer && f.text.includes(answer)));
    assert.equal((await room(c)).inputs,undefined);
    await c.locator('[data-live-moot]').click();
    await bench(c,pid,'scj-110');
    await heard(c,1);
    assert.ok((await c.locator('[data-moot-history]').textContent()).includes(answer));
    assert.deepEqual(await c.evaluate(() => window.LS.state.pos),{x:9,y:17});
    await b.waitForFunction(() => window.LS.online.room.moot?.watchers.length === 2);
    await c.locator('[data-moot-voices]').click();
    assert.equal(await c.locator('[data-moot-voices]').getAttribute('aria-pressed'),'false');
    assert.equal(await a.locator('[data-moot-voices]').getAttribute('aria-pressed'),'true');
    assert.equal(await b.locator('[data-moot-voices]').getAttribute('aria-pressed'),'true');
    console.log('The second spectator received the history only after joining and could mute independently.');
  }
  await b.locator('[data-view-choice="gallery"]').click();
  await b.locator('.live-moot canvas[data-view="gallery"]').waitFor();
  await shot(b, 'gallery');
  await a.setViewportSize({ width: 390, height: 844 });
  await a.waitForFunction(() => document.querySelector('.live-moot canvas').clientWidth <= innerWidth);
  assert.ok(await a.locator('.live-moot').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await shot(a, 'mobile');
  console.log('Both clients heard the same simulated follow-up. Replay and gallery controls stayed local.');

  await field.fill(draft);
  await b.locator('[data-moot-exit]').click();
  await b.locator('.live-moot').waitFor({ state: 'detached' });
  for (const page of [a,b]) await page.waitForFunction(n => window.LS.online.room.moot?.watchers.length === n,c ? 1 : 0);
  assert.equal((await room(b)).inputs, undefined);
  await b.locator('[data-station="live_moot"]').click();
  await bench(b, pid, 'scj-110');
  await heard(b, 3);
  assert.equal((await room(b)).id, initial.id);
  assert.ok((await b.locator('[data-moot-history]').textContent()).includes(answer));
  assert.equal(await b.evaluate(() => window.mootAudio.clips.length), 1);
  assert.equal(await readings(a), 1);
  assert.equal(await field.inputValue(), draft);
  await a.locator('[data-moot-exit]').click();
  await a.locator('[data-moot-confirm]').click();
  for (const page of [a, b, c].filter(Boolean)) {
    await page.waitForFunction(() => !window.LS.online.room.moot);
    await page.locator('.live-moot').waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(() => window.LS.state.pos),{x:12,y:19});
    const spoken = await page.evaluate(() => window.mootAudio.speech.join(' '));
    assert.ok(!spoken.includes(answer) && !spoken.includes(draft));
  }
  for (const query of accounts) {
    const response = await a.request.get(base + '/api/account/state?' + query);
    assert.equal(response.status(), 200);
    const saved = await response.text();
    assert.ok(!saved.includes(answer) && !saved.includes(draft));
  }
  assert.ok(!frames.some(f => f.text.includes(draft)));
  assert.ok(!requests.some(r => r.includes(answer) || r.includes(draft) || r.includes('/api/ask-justice')));
  assert.deepEqual(errors, []);
  console.log('Rejoining replayed only the current question. The session ended without saving answers or sending drafts.');
} finally {
  if (deviceVoice) await spectator.close();
  await browser.close();
}
