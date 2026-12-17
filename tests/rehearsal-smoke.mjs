// Optional offline browser check. Run node tests/rehearsal-smoke.mjs [dist/game.html]
// with Playwright installed or PLAYWRIGHT_PATH set. CHROME_PATH selects a browser.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { freshState } from '../js/state.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const game = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../game.html', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--mute-audio'] });
const marker = 'private-answer-731';

async function exercise(page) {
  const errors = [], requests = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => requests.push(request.url()));
  const save = { ...freshState(), zone: 'great_hall', pos: { x: 4, y: 17 } };
  // At 9:15 the judges are seated. Recess conversations can hide the phone HUD.
  save.clock.minute = 9 * 60 + 15;
  const muted = page.viewportSize().width < 600;
  await page.addInitScript(({ save, marker, muted }) => {
    // Track actual clip playback and synthetic utterances separately. No
    // installed voice, microphone or network speech provider is required.
    window.readings = [];
    window.clipsPlayed = [];
    document.addEventListener('playing',event => {
      window.clipsPlayed.push(event.target.currentSrc);
      event.target.dataset.played = 'true';
    },true);
    const voices = ['Samantha', 'Daniel', 'Fred', 'Ava (Premium)', 'Tom (Premium)'].map(name =>
      ({name, lang:'en-US', localService:true}));
    voices.push({name:'Ryan (Natural)', lang:'en-US', localService:false});
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window,'speechSynthesis',{value:Object.assign(new EventTarget(),{
      getVoices:()=>voices, cancel() {},
      speak(u) {
        if (u.volume !== 0) window.readings.push({text:u.text, name:u.voice?.name, local:u.voice?.localService});
        queueMicrotask(()=>{ u.onstart?.(); u.onend?.(); });
      },
    })});
    if (window !== top) return;
    localStorage.setItem('lawscape_save_v2', JSON.stringify(save));
    localStorage.setItem('lawscape_prefs_v1', JSON.stringify({ muted }));
    window.answerShared = false;
    addEventListener('message', event => {
      if (JSON.stringify(event.data)?.includes(marker)) window.answerShared = true;
    });
  }, { save, marker, muted });
  await page.goto(game.href);
  await page.locator('#btn-continue').click();
  await page.locator('[data-station="court_information"]').click();
  const desk = page.locator('dialog.argument[open]:has(.arg-offer)');
  const simulator = page.locator('dialog.arg-rehearsal');
  const back = simulator.locator('[data-back-desk]');
  const frame = simulator.frameLocator('iframe');
  const at = selector => frame.locator(selector);
  const click = selector => at(selector).click();
  const fill = answer => at('#answer').fill(answer);
  const text = selector => at(selector).innerText();
  const spoken = () => at('html').evaluate(() => window.readings);
  const fingerprint = () => page.evaluate(() => {
    const { zone, clock, gold, ethics, billableStudyMs } = window.LS.state;
    return { zone, clock, gold, ethics, billableStudyMs };
  });
  async function fit() {
    for (const el of [desk, simulator, at('html')]) {
      assert.ok(await el.evaluate(e => e.scrollWidth <= e.clientWidth + 1), 'Horizontal overflow');
    }
  }
  async function checkPrivacy() {
    assert.equal(await page.evaluate(marker => window.answerShared ||
      JSON.stringify([window.LS.state, localStorage, sessionStorage]).includes(marker), marker), false);
    assert.equal(await at('html').evaluate((_, marker) =>
      JSON.stringify([localStorage, sessionStorage]).includes(marker), marker), false);
  }
  await desk.waitFor();
  // The first paused frame settles the last clock checkpoint at the desk.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const before = await fingerprint();
  assert.equal(before.zone, 'great_hall');
  assert.ok(!requests.some(url => url.includes('/rehearsal/')), 'Practice assets loaded before opt-in');

  // A blind rehearsal must never fetch the case transcript or question clips.
  await desk.locator('[data-briefs]').click();
  await at('#begin').waitFor();
  assert.equal(await at('#auto').isChecked(), !muted);
  await at('[data-seat="scj-109"] img').waitFor();
  assert.equal(await at('[data-seat] img:visible').count(), 9);
  await fit();
  await at('#format').selectOption('full');
  await at('#who').selectOption('all');
  await at('#reserve').selectOption('5');
  await click('#begin');
  await click('#pause');
  assert.ok(await at('#answer').isDisabled());
  await click('#pause');
  const seats = ['Roberts', 'Thomas', 'Alito', 'Sotomayor', 'Kagan', 'Gorsuch', 'Kavanaugh', 'Barrett', 'Jackson'];
  for (const [name, minutes] of [['Gedge', 25], ['Connolly', 20], ['Suri', 10]]) {
    assert.ok((await text('aside h3')).includes(name));
    assert.match(await text('.feature h2'), /Opening/);
    assert.ok((await text('#monitor')).includes(minutes + ':00'));
    await fill('We seek reversal.');
    await click('#send');
    await click('#yield');
    for (const seat of seats) {
      assert.ok((await text('.feature h2')).includes(seat), 'Expected ' + seat);
      await click('#pass');
    }
  }
  assert.match(await text('.feature h2'), /Rebuttal/);
  assert.match(await text('#monitor'), /5:00/);
  await fill('We ask the Court to reverse. ' + marker);
  await click('#send');
  await at('#export').waitFor();
  assert.match(await text('#stage'), /3 advocates/);
  const readings = await spoken();
  assert.equal(!!readings.length,!muted);
  assert.ok(readings.every(u => u.local && u.name !== 'Fred' && !u.text.includes(marker)));
  if (!muted) assert.ok(new Set(readings.map(u => u.name)).size >= 2);
  await fit();
  await checkPrivacy();
  const [download] = await Promise.all([page.waitForEvent('download'), click('#export')]);
  const bytes = await Array.fromAsync(await download.createReadStream());
  const review = JSON.parse(Buffer.concat(bytes).toString());
  assert.equal(review.docket, '25-246');
  assert.equal(review.turns.at(-1).phase, 'rebuttal');
  assert.ok(review.turns.at(-1).answer.includes(marker));
  await click('[data-retry="0"]');
  assert.equal(await at('#answer').inputValue(), 'We seek reversal.');
  await back.click();
  await click('#stay');
  assert.equal(await at('#answer').inputValue(), 'We seek reversal.');
  await back.click();
  await click('#leave');
  await simulator.waitFor({ state: 'detached' });
  assert.ok(!requests.some(url => url.includes('/recordings/')), 'A recording entered the briefs session');

  await desk.locator('[data-rehearse]').click();
  assert.match(await text('.quote'), /sending the case back/);
  assert.match(await text('.feature'), /129:9/);
  assert.match(await text('.feature'), /United States, as amicus/);
  await at('.feature img[data-robot="scj-109"]').waitFor();
  assert.doesNotMatch(await text('#stage'), /one caveat/i);
  await fit();
  const clip = at('audio');
  assert.match(await clip.getAttribute('src'), /25-246-460\.mp3/);
  assert.equal(await clip.evaluate(audio => audio.muted), muted);
  assert.equal(await at('#autoRead').isChecked(), !muted);
  if (!muted) await at('audio[data-played]').waitFor();
  assert.equal(await clip.evaluate(() => window.clipsPlayed.length), muted ? 0 : 1);
  await clip.evaluate(audio => audio.play());
  await clip.evaluate(audio => audio.pause());
  await fill(marker);
  await click('#next');
  await click('#stay');
  assert.equal(await at('#answer').inputValue(), marker);
  await at('#search').fill('remand');
  await click('#stay');
  assert.equal(await at('#search').inputValue(), '');
  assert.equal(await at('#answer').inputValue(), marker);
  assert.match(await text('.quote'), /sending the case back/);
  for (const [answer, followup] of [
    ['The record is complete.', /legal issue/],
    ['Additional evidence is necessary.', /one fact/],
  ]) {
    await fill(answer);
    await click('#send');
    assert.doesNotMatch(await text('#stage'), /one caveat/i);
    await click('#continue');
    assert.match(await text('.quote'), followup);
    if (!muted) assert.match((await spoken()).at(-1).text,followup);
    else assert.deepEqual(await spoken(),[]);
    await click('#retryLast');
    assert.equal(await at('#answer').inputValue(), answer);
  }
  await fill('<b>' + marker + '</b>');
  await click('#send');
  assert.equal(await at('#choice b').count(), 0);
  await click('#compare');
  assert.match(await text('#actual'), /one caveat/i);
  assert.equal(await at('#actualAudio').getAttribute('src'), null);
  await checkPrivacy();
  await click('#reader');
  await click('#leave');
  await at('#t460.active').waitFor();
  assert.equal(await at('audio').getAttribute('src'), null);
  await at('#search').fill('remand');
  assert.ok(await at('.line:visible').count() > 0);
  assert.ok(await at('.line[hidden]').count() > 0);
  await click('#clear');
  await click('#t460 [data-take]');
  assert.equal(await at('#answer').inputValue(), '');
  if (!muted) await at('#autoRead').uncheck();
  await click('#next');
  await at('#speak').waitFor();
  assert.deepEqual(await spoken(),[]);
  await at('#autoRead').check();
  assert.ok((await spoken()).length);
  await at('#autoRead').uncheck();
  await click('#cases');
  await at('#findCase').fill('25-1311');
  await click('#caseList button');
  await at('#begin').waitFor();
  assert.ok(await at('[data-mode=replay]').isDisabled());
  assert.ok(await at('[data-mode=practice]').isDisabled());
  await click('#begin');
  await at('#answer').waitFor();
  await fit();
  await back.click();
  await simulator.waitFor({ state: 'detached' });
  assert.deepEqual(await fingerprint(), before);
  await desk.locator('[data-request]').click();
  await desk.locator('[data-desk]').click();
  await desk.locator('[data-close]').click();
  await desk.waitFor({ state: 'detached' });

  // Enter through the actual lectern interaction as well, without the desk.
  await page.evaluate(() => window.LS.enterZone('courtroom', { x: 12, y: 6 }));
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Take the lectern', exact: true }).click();
  await at('#answer').waitFor();
  await back.click();
  await simulator.waitFor({ state: 'detached' });
  assert.equal((await fingerprint()).zone, 'courtroom');
  assert.equal(await desk.count(), 0);

  // The solo camera uses the same in-world lectern, even from a file://
  // build. A scheduled case can start only from its briefs.
  const live = page.locator('.live-moot');
  const stepUp = () => page.locator('[data-station=live_moot]').click();
  const begin = live.locator('[data-moot-start]');
  await stepUp();
  await live.locator('[data-moot-start]:enabled').waitFor();
  assert.equal(await live.locator('[data-moot-case] option').count(), 27);
  assert.ok(await live.evaluate(e => e.scrollWidth <= e.clientWidth + 1));
  await live.locator('[data-moot-case]').selectOption('25-1311');
  await live.locator('[data-moot-start]:enabled').waitFor();
  assert.equal(await live.locator('[data-moot-format]').inputValue(), 'short');
  assert.ok(await live.locator('option[value=branch]').evaluate(o=>o.disabled));
  await begin.click();
  await live.locator('canvas[data-lectern=solo]').waitFor();
  assert.deepEqual(await page.evaluate(() => window.LS.state.pos), {x:12,y:6});
  assert.equal(await live.locator('[data-moot-voices]').getAttribute('aria-pressed'), String(!muted));
  for (let i=0; i<3; i++) await live.locator('[data-moot-pass]').click();
  assert.equal(await live.locator('[data-moot-history] article').count(), 3);
  assert.ok(!await live.locator('[data-moot-draft]').isVisible());
  await live.locator('[data-moot-exit]').click();
  await stepUp();
  await live.locator('[data-moot-start]:enabled').waitFor();
  await live.locator('[data-moot-format]').selectOption('full');
  await live.locator('[data-moot-role]').selectOption('all');
  await live.locator('[data-moot-reserve]').selectOption('5');
  await begin.click();
  assert.match(await live.locator('[data-moot-phase]').textContent(), /Opening.*25:00/);
  await live.locator('[data-moot-draft]').fill('<i>'+marker+'</i>');
  await live.locator('[data-moot-draft]').press('Control+Enter');
  await live.locator('[data-moot-yield]').click();
  assert.match(await live.locator('[data-moot-phase]').textContent(), /Individual questions/);
  assert.equal(await live.locator('[data-moot-history] i').count(), 0);
  await live.locator('[data-view-choice=bench]').click();
  await live.locator('canvas[data-view=bench]').waitFor();
  await live.locator('[data-moot-exit]').click();
  await live.locator('[data-moot-confirm]').click();
  await live.waitFor({state:'detached'});
  assert.equal(await page.evaluate(marker => JSON.stringify([window.LS.state,localStorage]).includes(marker),marker), false);

  // The separate scripted appeal should speak the witness and the bench
  // without an extra click, while keeping the player's drafts silent.
  await page.evaluate(()=>{window.readings.length=0});
  await page.locator('[data-station="vega"]').click();
  await page.getByRole('button',{name:'Private practice',exact:true}).click();
  for (const move of ['view','wheels','limit','seal','reserve','ready','motion']) {
    await page.locator('[data-move="'+move+'"]').click();
  }
  const script = await page.evaluate(()=>window.readings.map(u=>u.text));
  if (muted) assert.deepEqual(script,[]);
  else {
    assert.match(script[0],/camera caught the crossing/);
    assert.match(script.at(-1),/sending a command/);
  }
  await page.locator('#panel-close').click();

  // Replacing the save in a second tab must close both dialogs even with an
  // unsent answer. Both tabs share only this disposable browser context.
  await page.evaluate(() => window.LS.enterZone('great_hall', { x: 5, y: 17 }));
  await page.locator('[data-station="court_information"]').click();
  await desk.locator('[data-rehearse]').click();
  await fill(marker);
  const other = await page.context().newPage();
  try {
    await other.goto(game.href);
    await other.evaluate(() => {
      const next = JSON.parse(localStorage.getItem('lawscape_save_v2'));
      next.name = 'New attorney';
      localStorage.setItem('lawscape_save_v2', JSON.stringify(next));
    });
    await simulator.waitFor({ state: 'detached' });
    await desk.waitFor({ state: 'detached' });
    await page.locator('#title-screen').waitFor();
    assert.equal(await page.evaluate(marker => window.answerShared ||
      JSON.stringify(localStorage).includes(marker), marker), false);
  } finally {
    await other.close();
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(requests.filter(url => /^https?:/.test(url) || url.includes(marker)), []);
}

try {
  for (const [width, height] of [[1360, 850], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 600,
      offline: true, reducedMotion: 'reduce' });
    try {
      await exercise(await context.newPage());
      console.log('PASS · in-game oral argument · ' + width + '×' + height);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
