// Optional offline browser check. Run node tests/water-debate-online-smoke.mjs
// with Playwright installed or PLAYWRIGHT_PATH set. CHROME_PATH selects a browser.
// Real debate UI and room handlers, with an in-memory transport instead of sockets.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { debateLine, lastStep, voteStep } from '../js/data/agent-debate.js';
import { PROTOCOL_VERSION } from '../js/online/protocol.js';
import { ZONES } from '../js/world/zones.js';
import { createRoom, onConnect, onLeave, onMessage, snapshotFor } from '../server/room-logic.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--mute-audio'] });
const origin = 'https://lawscape.invalid';
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/css/justice-chat.css">
  <main id="panel"><div id="panel-inner"><div id="panel-body"></div></div></main>`;

try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.routeWebSocket('**/*', socket => { errors.push(socket.url()); return socket.close(); });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    requests.push(url.href);
    if (url.origin === origin && url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (url.origin === origin && (/^\/js\/[\w/-]+\.js$/.test(url.pathname) ||
        url.pathname === '/css/justice-chat.css' || url.pathname === '/assets/mars/horizon.webp')) {
      return route.fulfill({ path: fileURLToPath(new URL('..' + url.pathname, import.meta.url)) });
    }
    errors.push(url.href);
    return route.abort();
  });
  await page.goto(origin);
  await page.evaluate(async () => {
    const { openDebate } = await import('/js/ui/agent-debate.js');
    const { waterPackVerified } = await import('/js/data/water-replay.js');
    if (!waterPackVerified) throw new Error('Smoke test requires the checked JVM pack');
    window.storageWrites = [];
    for (const op of ['setItem', 'removeItem', 'clear']) {
      const original = Storage.prototype[op];
      Storage.prototype[op] = function (...args) {
        window.storageWrites.push(op);
        return original.apply(this, args);
      };
    }
    window.framesSent = [];
    const client = { send(t, data) { window.framesSent.push(JSON.stringify({ t, ...data })); return true; } };
    window.debate = openDebate(document.querySelector('#panel-body'), client, () => window.debate.close());
  });

  const room = createRoom();
  const zone = 'judges_chambers';
  let now = 1000000, seq = 0;
  const send = (cid, payload) => onMessage(room, cid, JSON.stringify({ v: PROTOCOL_VERSION, seq: ++seq, ...payload }), now += 100);
  function enter(cid) {
    onConnect(room, { cid, pid: cid, name: 'Private ' + cid }, now);
    send(cid, { t: 'join', zone, ...ZONES[zone].spawn });
  }
  async function deliver(fx) {
    assert.ok(!fx.broadcast.some(e => e.msg.t === 'debate'));
    assert.ok(!fx.unicast.some(e => e.msg.t === 'debate' && e.cid === 'observer'));
    assert.ok(!fx.unicast.some(e => e.msg.t === 'error'));
    const messages = fx.unicast.filter(e => e.cid === 'B' && e.msg.t === 'debate').map(e => e.msg);
    await page.evaluate(messages => messages.forEach(m => window.debate.receive(m)), messages);
  }
  const remote = (cid, op, step, choice) => deliver(send(cid, { t: 'debate', op, step, choice }));
  async function clientFrames(...expected) {
    const frames = await page.evaluate(() => window.framesSent.splice(0).map(frame => JSON.parse(frame)));
    assert.deepEqual(frames, expected.map(data => ({ t: 'debate', ...data })));
    for (const frame of frames) await deliver(send('B', frame));
  }
  const panel = page.locator('.agent-debate');
  const replay = page.locator('.wr-dialog[open]');
  const practice = panel.locator('.ad-replay');
  const mandate = replay.locator('select[name=mandate]');
  const trace = () => replay.evaluate(el => ({
    markup: el.innerHTML, values: [...el.querySelectorAll('select')].map(s => s.value),
  }));

  // B is the browser player. A hosts, C participates and the observer never joins the debate.
  for (const cid of ['A', 'B', 'C', 'observer']) enter(cid);
  await remote('A', 'join');
  await clientFrames({ op: 'join' });
  await remote('C', 'join');
  for (let step = 0; step < voteStep; step++) await remote('A', 'next', step);
  await panel.locator('.ad-ballot button').nth(1).click();
  await clientFrames({ op: 'vote', step: voteStep, choice: 1 });
  await remote('A', 'vote', voteStep, 0);
  await remote('C', 'vote', voteStep, 0);
  assert.equal(room.conns.get('B').debate.vote, 1);

  const before = snapshotFor(room, 'observer', now);
  const beforeRequests = requests.length;
  await practice.click();
  assert.match(await replay.locator('.wr-kicker').textContent(), /private practice/i);
  assert.equal(await mandate.inputValue(), 'negotiate', 'Unrevealed personal ballot leaked to practice');
  await mandate.selectOption('exact');
  await replay.locator('select[name=supplier]').selectOption('lien');
  await replay.locator('select[name=deputy]').selectOption('true');
  await replay.locator('.wr-compare').click();
  await replay.locator('.wr-next').click();
  await replay.locator('.wr-next').click();
  await replay.locator('[data-predict=no]').click();
  assert.match(await replay.locator('.wr-feedback').textContent(), /crop lien/i);
  await replay.locator('.wr-finish').click();
  const privateTrace = await trace();
  assert.doesNotMatch(privateTrace.markup, /Private [ABC]|\d+\/\d+ voted/);
  assert.deepEqual(snapshotFor(room, 'observer', now), before);
  await clientFrames();

  // A reveals a different mandate and disconnects. B inherits the room behind the modal.
  await remote('A', 'next', voteStep);
  await deliver(onLeave(room, 'A', 'left', now += 100));
  assert.deepEqual(room.conns.get('B').debate.result, { branch: 0, counts: [2, 1, 0] });
  assert.equal(room.conns.get('B').debate.vote, null);
  assert.deepEqual(await trace(), privateTrace);
  await page.keyboard.press('Escape');
  await replay.waitFor({ state: 'detached' });
  assert.ok(await practice.evaluate(b => b === document.activeElement));
  assert.match(await panel.locator('.ad-room').textContent(), /You host/);
  assert.equal(await panel.locator('.ad-turn p').textContent(), debateLine(voteStep + 1, 0).text);
  assert.ok(await panel.locator('.ad-next').isVisible());
  await clientFrames();

  // Opening again uses the revealed mandate. A reconnect sends just a join,
  // and the new host C can finish and restart without resetting B's private view.
  await practice.click();
  assert.match(await replay.locator('.wr-kicker').textContent(), /private replay/i);
  assert.equal(await mandate.inputValue(), 'draft');
  await replay.locator('.wr-next').click();
  const reopened = await trace();
  await page.evaluate(() => window.debate.reconnecting());
  await deliver(onLeave(room, 'B', 'left', now += 100));
  enter('B');
  await page.evaluate(() => window.debate.resume());
  await clientFrames({ op: 'join' });
  for (let step = voteStep + 1; step <= lastStep; step++) await remote('C', 'next', step);
  assert.deepEqual(await trace(), reopened);
  await replay.locator('.wr-close').click();
  assert.equal(await panel.locator('.ad-turn p').textContent(), debateLine(0).text);
  assert.match(await panel.locator('.ad-room').textContent(), /Host: Private C/);
  assert.ok(await panel.locator('.ad-next').isHidden());
  await clientFrames();

  await practice.click();
  await page.evaluate(() => window.debate.close());
  await clientFrames({ op: 'leave' });
  assert.equal(await page.locator('.wr-dialog, .agent-debate').count(), 0);
  assert.deepEqual(await page.evaluate(() => window.storageWrites), []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  assert.deepEqual(requests.slice(beforeRequests), []);
  assert.deepEqual(errors, []);
  console.log('Water replay stayed private through tally, host handoff, reconnect, restart and close.');
} finally {
  await browser.close();
}
