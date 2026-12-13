#!/usr/bin/env node
// End-to-end smoke test against a local `wrangler dev` (npm run online:dev).
// Not part of `npm test`: it needs the Workers runtime listening on
// http://localhost:8787 with DEV_IDENTITY_EMAIL set in .dev.vars so that
// `?dev_email=` can impersonate several players.

import process from 'node:process';
import { CUSTODY_POS } from '../js/world/east.js';
import { assignedDesk,deskSeats,LIMITS, CLOSE_CODES } from '../js/online/protocol.js';

const BASE = process.env.LAWSCAPE_ONLINE_URL || 'http://localhost:8787';
const WS_BASE = BASE.replace(/^http/, 'ws');
const results = [];
const RUN = Date.now().toString(36);
const email = (n) => `smoke${n}-${RUN}@example.com`;
const api = (path, who, init) => fetch(`${BASE}${path}${path.includes('?') ? '&' : '?'}dev_email=${encodeURIComponent(who)}`, init);
const post = (path, who, body) => api(path, who, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const ONLY = (process.env.SMOKE_ONLY || '').split(',').filter(Boolean);
async function check(name, fn) {
  if (ONLY.length && !ONLY.some((part) => name.includes(part))) return;
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error });
    console.log(`FAIL ${name}\n     ${error?.stack || error}`);
  }
}

function expect(condition, message) { if (!condition) throw new Error(message); }

function open(who, { timeout = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${WS_BASE}/ws?dev_email=${encodeURIComponent(who)}`);
    const inbox = [];
    const waiters = [];
    const closed = new Promise((done) => { ws.addEventListener('close', (event) => done({ code: event.code, reason: event.reason })); });
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      const index = waiters.findIndex((waiter) => waiter.match(msg));
      if (index >= 0) waiters.splice(index, 1)[0].resolve(msg);
      else inbox.push(msg);
    });
    const api = {
      ws, inbox, closed,
      send(msg) { ws.send(JSON.stringify({ v: 1, seq: 1, ...msg })); },
      next(match, ms = timeout) {
        const found = inbox.findIndex(match);
        if (found >= 0) return Promise.resolve(inbox.splice(found, 1)[0]);
        return new Promise((res, rej) => {
          const timer = setTimeout(() => { waiters.splice(waiters.indexOf(waiter), 1); rej(new Error(`timed out waiting for ${match.name || 'message'}`)); }, ms);
          const waiter = { match, resolve: (msg) => { clearTimeout(timer); res(msg); } };
          waiters.push(waiter);
        });
      },
      close() { try { ws.close(1000, 'done'); } catch { /* ignore */ } },
    };
    ws.addEventListener('open', () => resolve(api));
    ws.addEventListener('error', () => reject(new Error(`socket failed for ${who}`)));
    setTimeout(() => reject(new Error(`socket open timed out for ${who}`)), timeout);
  });
}

const is = (t) => { const match = (msg) => msg.t === t; Object.defineProperty(match, 'name', { value: t }); return match; };
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const sockets = [];
async function connect(who) { const s = await open(who); sockets.push(s); return s; }

let holmesUp = false;
await check('health is public', async () => {
  const res = await fetch(`${BASE}/health`);
  expect(res.status === 200, `status ${res.status}`);
  expect(res.headers.get('content-type')?.includes('application/json'), 'json content type');
  const body = await res.json();
  expect(body.ok === true && body.online === true && body.v === 1, JSON.stringify(body));
  expect(typeof body.holmes === 'boolean', `health.holmes should be a boolean: ${JSON.stringify(body)}`);
  expect(typeof body.justices === 'boolean', 'health.justices reports availability');
  holmesUp = body.holmes;
});

await check('me reports the dev identity', async () => {
  const res = await api('/api/me', email(1));
  expect(res.status === 200, `status ${res.status}`);
  const body = await res.json();
  expect(body.ok === true && body.email === email(1), JSON.stringify(body));
});

const clientId = `smoke-${Date.now()}`;
let seq = 0,workstation,approach;
await check('create a character, then act with a duplicate seq', async () => {
  const create = { clientId, seq: ++seq, action: { type: 'create_character', name: 'Smoke Tester', gender: 'female', appearance: { skin: 3 } } };
  let res = await post('/api/account/act', email(1), create);
  let body = await res.json();
  expect(res.status === 200 && body.ok === true && body.state?.name === 'Smoke Tester', `create: ${res.status} ${JSON.stringify(body).slice(0, 200)}`);
  res = await post('/api/account/act', email(1), create);
  body = await res.json();
  expect(res.status === 200 && body.ok === true && body.state?.name === 'Smoke Tester', 'replay returns the stored response');
  res = await post('/api/account/act', email(1), { clientId, seq: 2, action: { type: 'create_character', name: 'Second' } });
  body = await res.json();
  expect(res.status === 409 && body.code === 'active', `second create: ${res.status} ${body.code}`);
  seq = 2;
  const act = { clientId, seq: ++seq, action: { type: 'set_practice_pack', id: 'mpre' } };
  res = await post('/api/account/act', email(1), act);
  body = await res.json();
  expect(res.status === 200 && body.ok === true && body.state.practicePack === 'mpre' && body.seq === seq, `act: ${res.status} ${JSON.stringify(body).slice(0, 200)}`);
  const first = JSON.stringify(body);
  res = await post('/api/account/act', email(1), { ...act, action: { type: 'set_practice_pack', id: 'sqe' } });
  body = await res.json();
  expect(JSON.stringify(body) === first, 'duplicate seq returns the identical stored response');
  res = await post('/api/account/act', email(1), { clientId, seq: 1, action: { type: 'set_practice_pack', id: 'sqe' } });
  expect(res.status === 200, 'ledgered seq 1 still replays');
  res = await post('/api/account/act', email(1), { clientId: `${clientId}-b`, seq: 1, action: { type: 'nope' } });
  expect(res.status === 400, `unknown action ${res.status}`);
  res = await api('/api/account/state', email(1));
  body = await res.json();
  expect(res.status === 200 && body.ok && body.state.practicePack === 'mpre' && Number.isInteger(body.serverNow), 'state read');
  res = await api('/api/account/state', email(2));
  expect(res.status === 404, `state without a character: ${res.status}`);
  res = await api('/api/me', email(1));
  body = await res.json();
  expect(body.hasCharacter === true && body.runStatus === 'active' && body.name === 'Smoke Tester', JSON.stringify(body));
});

await check('unauthenticated identities are refused', async () => {
  const res = await fetch(`${BASE}/api/me?dev_email=not-an-email`);
  expect(res.status === 401, `status ${res.status}`);
});

let a;
await check('socket: snapshot, join, and a second socket for the same email closes the first with 4002', async () => {
  const first = await connect(email(1));
  const snap = await first.next(is('snapshot'));
  expect(snap.you.name === 'Smoke Tester', `presence name from the account: ${snap.you.name}`);
  expect(Number.isInteger(snap.seq) && Array.isArray(snap.players), 'snapshot shape');
  workstation=assignedDesk(snap.you.unit)||'S'+(snap.you.suite-100);
  const seat=deskSeats()[workstation];
  approach={x:seat.x,y:seat.y+2};
  const visit=async zone=>(await post('/api/account/act',email(1),{clientId,seq:++seq,action:{type:'set_zone',zone}})).json();
  expect(!(await visit('associates')).ok,'unvisited floor stays locked');
  for(const id of ['hallway','lobby','street','lq_lobby','lq_hq','lq_lab','lq_conference','lq_lobby','street'])expect((await visit(id)).ok,'enter '+id);
  first.send({t:'join',zone:'lq_lobby',x:13,y:13});
  first.send({t:'zone',zone:'lq_lab',x:6,y:9});
  first.send({t:'zone',zone:'lq_conference',x:4,y:3});
  first.send({t:'chair',x:4,y:4});
  const claim=await first.next(is('chair'));
  expect(claim.seated&&claim.zone==='lq_conference'&&claim.y===4,'sat at LQ conference table');
  first.send({t:'stand'});
  const leftSeat=await first.next(is('chair'));
  expect(!leftSeat.seated&&leftSeat.y===3,'left via the aisle');
  const skipped=await visit('lq_hq');
  expect(!skipped.ok && /elevator/i.test(skipped.message),'previous visit cannot skip the LQ elevator');
  for(const id of ['office','associates'])expect((await visit(id)).ok,'enter '+id);
  first.send({t:'zone',zone:'associates',...approach});
  a = await connect(email(1));
  const closed = await Promise.race([first.closed, sleep(5000).then(() => null)]);
  expect(closed && closed.code === CLOSE_CODES.replaced, `first socket close: ${JSON.stringify(closed)}`);
  const snap2 = await a.next(is('snapshot'));
  expect(!snap2.players.some((p) => p.pid === snap.you.pid), 'replaced player is not in the roster');
  a.send({t:'join',zone:'associates',...approach});
});

await check('socket: bad path yields error bad_move; good path is relayed to the other player', async () => {
  const b = await connect(email(2));
  const snapB = await b.next(is('snapshot'));
  expect(snapB.players.length === 1 && snapB.players[0].name === 'Smoke Tester', `roster seen by B: ${JSON.stringify(snapB.players)}`);
  b.send({ t: 'join', zone: 'associates', x: 11, y: 11 });
  const joined = await a.next(is('joined'));
  expect(joined.p.name === 'Attorney', 'player without a character joins as Attorney');
  a.send({ t: 'move', path: [[0, 3], [0, 4]] });
  const err = await a.next(is('error'));
  expect(err.code === 'bad_move', `error code ${err.code}`);
  const path=[[approach.x+1,approach.y],[approach.x,approach.y]];
  a.send({t:'move',path});
  const moved = await b.next(is('moved'));
  expect(JSON.stringify(moved.path) === JSON.stringify(path), 'moved relayed to B');
  b.send({ t: 'ping' });
  const pong = await b.next(is('pong'));
  expect(pong.t === 'pong', 'auto-response pong');
  b.send({ t: 'status', kind: 'library' });
  const status = await a.next(is('status'));
  expect(status.label === 'At the Rule Library', `status label ${status.label}`);
  b.close();
  const left = await a.next(is('left'));
  expect(left.pid === joined.p.pid, 'left relayed to A');
});

await check('socket: desk claim is visible to a second socket and released on close', async () => {
  await sleep(700); // let A finish walking up to the desk: the chair is behind it
  a.send({ t: 'sit', desk: workstation, label: 'Smoke <Desk>' });
  const ack = await a.next(is('desk'));
  expect(ack.deskId === workstation && ack.name === 'Smoke Tester' && ack.label === 'Smoke Desk', `desk ack ${JSON.stringify(ack)}`);
  const c = await connect(email(3));
  const snap = await c.next(is('snapshot'));
  expect(snap.desks[workstation]?.name === 'Smoke Tester' && snap.desks[workstation]?.label === 'Smoke Desk', `desk in snapshot: ${JSON.stringify(snap.desks)}`);
  c.send({ t: 'join', zone: 'associates', x: 11, y: 11 });
  c.send({ t: 'sit', desk: workstation });
  const taken = await c.next(is('error'));
  expect(taken.code === 'desk_taken', `expected desk_taken, got ${taken.code}`);
  a.close();
  const released = await c.next((msg) => msg.t === 'desk' && msg.pid === null);
  expect(released.deskId === workstation, 'desk released on close');
  const left = await c.next(is('left'));
  expect(left.reason === 'left', `leave reason ${left.reason}`);
  c.close();
  await sleep(200);
});

await check('apartments are assigned and the doorbell admits a guest until the host leaves', async () => {
  for (const s of sockets) s.close();
  await sleep(400);
  // Fixed identities keep their units from one smoke run to the next.
  const host = await connect('smoke-host@example.com'), guest = await connect('smoke-guest@example.com');
  const hostSnap = await host.next(is('snapshot')), guestSnap = await guest.next(is('snapshot'));
  if (!hostSnap.you.unit || !guestSnap.you.unit) {
    console.log('     SKIP (all ten units are held by earlier smoke runs; delete .wrangler/state to free them)');
    host.close(); guest.close(); return;
  }
  expect(hostSnap.you.unit !== guestSnap.you.unit, `units ${hostSnap.you.unit} / ${guestSnap.you.unit}`);
  expect(Object.keys(guestSnap.units).length >= 2, `register in the snapshot: ${JSON.stringify(guestSnap.units)}`);
  const floor = Math.ceil(hostSnap.you.unit / 2);
  host.send({ t: 'join', zone: 'hallway', inst: floor, x: 5, y: 2 });
  guest.send({ t: 'join', zone: 'hallway', inst: floor, x: 5, y: 2 });
  await sleep(150);
  guest.send({ t: 'zone', zone: 'apartment', inst: hostSnap.you.unit, x: 4, y: 7 });
  const locked = await guest.next(is('error'));
  expect(locked.code === 'locked', `uninvited entry: ${locked.code}`);
  host.send({ t: 'zone', zone: 'apartment', inst: hostSnap.you.unit, x: 4, y: 7 });
  await sleep(150);
  guest.send({ t: 'ring', unit: hostSnap.you.unit });
  const bell = await host.next(is('ring'));
  expect(bell.pid === guestSnap.you.pid, JSON.stringify(bell));
  host.send({ t: 'admit', pid: bell.pid, ok: true });
  const admitted = await guest.next(is('admitted'));
  expect(admitted.ok === true && admitted.unit === hostSnap.you.unit && admitted.home && Array.isArray(admitted.home.upgrades), JSON.stringify(admitted));
  guest.send({ t: 'zone', zone: 'apartment', inst: hostSnap.you.unit, x: 4, y: 7 });
  await sleep(150);
  host.send({ t: 'zone', zone: 'hallway', inst: floor, x: 5, y: 2 });
  const evict = await guest.next(is('evict'));
  expect(evict.zone === 'hallway' && evict.inst === floor, JSON.stringify(evict));
  host.close(); guest.close();
  await sleep(300);
});

await check(`socket: the ${LIMITS.roomCapacity + 1}th distinct player is closed with 4003`, async () => {
  for (const s of sockets) s.close();
  await sleep(500);
  const room = [];
  for (let n = 10; n < 10 + LIMITS.roomCapacity; n++) {
    const s = await connect(email(n));
    await s.next(is('snapshot'));
    s.send({ t: 'join', zone: 'office', x: 6, y: 10 });
    room.push(s);
  }
  const extra = await connect(email(99));
  extra.send({ t: 'join', zone: 'office', x: 6, y: 10 }); // a real client joins immediately
  const closed = await Promise.race([
    extra.closed,
    extra.next(is('snapshot')).then((snap) => ({ snapshot: snap.players.length }), () => null),
    sleep(5000).then(() => null),
  ]);
  expect(closed && closed.code === CLOSE_CODES.full, `extra socket close: ${JSON.stringify(closed)}`);
  for (const s of room) s.close();
  await sleep(300);
});

// Justice Holmes at the bench. These run against HOLMES_STUB=1 with the caps
// from .dev.vars.example (two questions per player, one in flight) and never
// spend tokens; with no key and no stub they only confirm the judge sleeps.
async function holmesCheck(name, fn) {
  await check(`ask-holmes: ${name}`, async () => {
    if (!holmesUp) { console.log('     SKIP (health.holmes is false: set HOLMES_STUB=1 in .dev.vars)'); return; }
    await fn();
  });
}
const ask = async (who, question) => { const res = await post('/api/ask-holmes', who, { question }); return { res, body: await res.json() }; };
const status = async (who) => { const res = await api('/api/ask-holmes', who); return { res, body: await res.json() }; };

async function attorney(who, name) {
  const res = await post('/api/account/act', who, { clientId: `smoke-holmes-${name}`, seq: 1, action: { type: 'create_character', name, gender: 'male', appearance: { skin: 2 } } });
  expect(res.status === 200, `create ${name}: ${res.status}`);
}

await check('ask-holmes: the bench sleeps without a key or the stub', async () => {
  if (holmesUp) { console.log('     SKIP (the bench is awake in this run)'); return; }
  await attorney(email(8), 'Sleepy Smoke');
  const { res, body } = await ask(email(8), 'Is the court in session?');
  expect(res.status === 503 && body.code === 'holmes_asleep', `${res.status} ${JSON.stringify(body)}`);
  const seen = await status(email(8));
  expect(seen.body.enabled === false, JSON.stringify(seen.body));
});

await check('ask-holmes: unauthenticated identities are refused', async () => {
  const res = await fetch(`${BASE}/api/ask-holmes?dev_email=not-an-email`);
  expect(res.status === 401, `status ${res.status}`);
});

await holmesCheck('status before any question', async () => {
  const { res, body } = await status(email(1));
  expect(res.status === 200 && body.ok && body.enabled === true, JSON.stringify(body));
  expect(body.remaining.player === 2 && body.limits.perPlayer === 2 && body.limits.maxQuestionChars === 500, JSON.stringify(body));
  expect(Array.isArray(body.transcript) && body.transcript.length === 0, 'empty transcript');
});

await holmesCheck('an account without an attorney cannot approach the bench', async () => {
  const { res, body } = await ask(email(2), 'May I?');
  expect(res.status === 404 && body.code === 'no_character', `${res.status} ${JSON.stringify(body)}`);
});

await holmesCheck('bad bodies are rejected before any quota is spent', async () => {
  let res = await post('/api/ask-holmes', email(1), {});
  expect(res.status === 400 && (await res.json()).code === 'bad_request', `missing question: ${res.status}`);
  res = await post('/api/ask-holmes', email(1), { question: '   ' });
  expect(res.status === 400 && (await res.json()).code === 'bad_question', `blank question: ${res.status}`);
  res = await post('/api/ask-holmes', email(1), { question: 'x'.repeat(501) });
  expect(res.status === 400 && (await res.json()).code === 'bad_question', `long question: ${res.status}`);
  const seen = await status(email(1));
  expect(seen.body.remaining.player === 2, `remaining after bad bodies: ${JSON.stringify(seen.body.remaining)}`);
});

// Questions are taken under advisement: the request returns 202 at once and
// the ruling arrives in the attorney's BarMail (account.holmesMail).
const mailOf = async (who) => { const res = await api('/api/account/state', who); const body = await res.json(); return body.state?.holmesMail || []; };
async function waitMail(who, count, ms = 8000) {
  const until = Date.now() + ms;
  for (;;) {
    const mail = await mailOf(who);
    if (mail.length >= count) return mail;
    if (Date.now() > until) throw new Error(`expected ${count} chambers mail, have ${mail.length}`);
    await sleep(150);
  }
}

await holmesCheck('two questions are queued, answered by BarMail, then quota_player', async () => {
  const first = await ask(email(1), 'May I keep a client file after the engagement ends?');
  expect(first.res.status === 202 && first.body.ok === true && first.body.queued === true, `${first.res.status} ${JSON.stringify(first.body).slice(0, 200)}`);
  expect(first.body.answer === undefined, 'the bench does not answer live');
  expect(first.body.remaining.player === 1, JSON.stringify(first.body.remaining));
  let mail = await waitMail(email(1), 1);
  expect(mail[0].kind === 'answer' && mail[0].a.includes('[stub]') && mail[0].q.includes('client file') && mail[0].read === false, JSON.stringify(mail[0]).slice(0, 200));
  const second = await ask(email(1), 'And if the client objects?');
  expect(second.res.status === 202 && second.body.remaining.player === 0, JSON.stringify(second.body).slice(0, 200));
  mail = await waitMail(email(1), 2);
  expect(mail[0].q.includes('objects') && mail[1].q.includes('client file'), 'newest ruling first');
  const third = await ask(email(1), 'One more?');
  expect(third.res.status === 429 && third.body.code === 'quota_player', `${third.res.status} ${JSON.stringify(third.body)}`);
  const seen = await status(email(1));
  expect(seen.body.remaining.player === 0 && seen.body.transcript.length === 2 && seen.body.pending === 0, JSON.stringify(seen.body));
  const read = await post('/api/account/act', email(1), { clientId: 'smoke-holmes-read', seq: 1, action: { type: 'read_holmes_mail', id: mail[0].id } });
  expect(read.status === 200 && (await read.json()).state.holmesMail[0].read === true, 'opening a ruling marks it read');
});

await holmesCheck('a refusal arrives by mail and counts against the quota', async () => {
  await attorney(email(4), 'Refused Smoke');
  const { res, body } = await ask(email(4), '!refuse anything at all');
  expect(res.status === 202 && body.queued, `${res.status} ${JSON.stringify(body)}`);
  const mail = await waitMail(email(4), 1);
  expect(mail[0].kind === 'refused', JSON.stringify(mail[0]));
  const seen = await status(email(4));
  expect(seen.body.remaining.player === 1, JSON.stringify(seen.body.remaining));
});

await holmesCheck('a provider error arrives as a notice and is not charged', async () => {
  await attorney(email(7), 'Error Smoke');
  const { res } = await ask(email(7), '!error please');
  expect(res.status === 202, `${res.status}`);
  const mail = await waitMail(email(7), 1);
  expect(mail[0].kind === 'error', JSON.stringify(mail[0]));
  const seen = await status(email(7));
  expect(seen.body.remaining.player === 2, JSON.stringify(seen.body.remaining));
});

await holmesCheck('the in-flight cap answers busy while another matter is under advisement', async () => {
  await attorney(email(5), 'Slow Smoke');
  await attorney(email(6), 'Patient Smoke');
  const [one, two] = await Promise.all([ask(email(5), '!slow a long matter'), ask(email(6), '!slow another matter')]);
  const statuses = [one.res.status, two.res.status].sort();
  expect(statuses[0] === 202 && statuses[1] === 503, `statuses ${statuses.join(',')}: ${JSON.stringify([one.body, two.body]).slice(0, 300)}`);
  const busy = one.res.status === 503 ? one.body : two.body;
  expect(busy.code === 'busy', `busy code ${busy.code}`);
  const asker = one.res.status === 202 ? email(5) : email(6);
  const again = await ask(asker, 'A second matter while the first is pending?');
  expect(again.res.status === 503 && again.body.code === 'busy', 'one matter per attorney at a time');
  await waitMail(asker, 1, 10000);
  const retry = await ask(email(5), 'Is the bench free now?');
  const retry6 = await ask(email(6), 'Is the bench free now?');
  expect([retry.res.status, retry6.res.status].includes(202), 'the bench is free again after the slow matter');
});

await check('chat reaches the same room only', async () => {
  for (const s of sockets) s.close();
  await sleep(400);
  const one = await connect(email(21)), two = await connect(email(22)), away = await connect(email(23));
  const snap = await one.next(is('snapshot'));
  await two.next(is('snapshot')); await away.next(is('snapshot'));
  one.send({ t: 'join', zone: 'street', x: 4, y: 6 });
  two.send({ t: 'join', zone: 'street', x: 5, y: 6 });
  away.send({ t: 'join', zone: 'office', x: 6, y: 10 });
  await sleep(200);
  let sawAway = false;
  away.next(is('chat'), 1500).then(() => { sawAway = true; }).catch(() => {});
  one.send({ t: 'chat', text: '  hello   avenue ' });
  const line = await two.next(is('chat'));
  expect(line.text === 'hello avenue' && line.pid === snap.you.pid, JSON.stringify(line));
  const echo = await one.next(is('chat'));
  expect(echo.text === 'hello avenue', 'the sender sees their own line');
  await sleep(300);
  expect(sawAway === false, 'chat stayed in its room');
  for (const s of [one, two, away]) s.close();
  await sleep(300);
});

await check('ask-justice requires identity, same origin, an active player and a live courtroom socket', async () => {
  const origin = new URL(BASE).origin;
  const who = email(61);
  const path = '/api/ask-justice';
  const payload = { justiceId: 'scj-106', question: 'Private question ' + RUN, requestId: 'justice-' + RUN };
  const send = (player = who, body = payload, from = origin) => api(path, player, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: from }, body: JSON.stringify(body),
  });
  const health = await (await fetch(BASE + '/health')).json();
  expect((await send('invalid')).status === 401, 'authentication');
  expect((await send(who, payload, 'https://example.org')).status === 400, 'origin');
  expect((await send(who, { ...payload, email: who })).status === 400, 'no extra fields');
  const closed = await send();
  expect(closed.status === (health.justices ? 409 : 503), 'closed or disabled');
  if (!health.justices) {
    expect((await closed.json()).code === 'disabled', 'suggestions only');
    return;
  }
  // Only the isolated, free local stub exercises successful generation.
  if (!health.justicesStub || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(BASE).hostname)) return;
  const actions = [{ type: 'create_character', name: 'Recess Visitor' },
    ...['hallway','lobby','street','great_hall','courtroom'].map(zone => ({ type: 'set_zone', zone }))];
  for (const [i, action] of actions.entries()) {
    const res = await post('/api/account/act', who, { clientId, seq: i + 1, action });
    expect((await res.json()).ok, 'courtroom route ' + i);
  }
  expect((await send()).status === 409, 'saved zone alone cannot spend');
  const visitor = await connect(who), observer = await connect(email(62));
  try {
    await visitor.next(is('snapshot'));
    await observer.next(is('snapshot'));
    visitor.send({ t: 'join', zone: 'courtroom', x: 12, y: 19 });
    observer.send({ t: 'join', zone: 'courtroom', x: 12, y: 18 });
    await sleep(200);
    visitor.send({ t: 'chat', text: 'Ready for recess' });
    await observer.next(msg => msg.t === 'chat' && msg.text === 'Ready for recess');
    const res = await send(), body = await res.json();
    expect(body.ok && body.stub && body.requestId === payload.requestId && body.justiceId === payload.justiceId, 'source reply ' + res.status);
    expect(res.headers.get('Cache-Control') === 'no-store' && body.source?.short === 'Starbucks', 'private response');
    const replay = await send();
    expect(replay.status === 409 && (await replay.json()).code === 'duplicate', 'do not dispatch twice');
    const saved = await (await api('/api/account/state', who)).text();
    await sleep(150);
    for (const line of [saved, JSON.stringify(visitor.inbox), JSON.stringify(observer.inbox)]) {
      expect(!line.includes(payload.question) && !line.includes(body.text), 'no question or answer in the save or room');
    }
  } finally { visitor.close(); observer.close(); }
});

await check('jail visitors can walk outside the locked cell but cannot enter it',async()=>{
  const who=email(32);
  const create={type:'create_character',name:'Jail Visitor'};
  const route=[create,...['hallway','lobby','street','jail'].map(zone=>({type:'set_zone',zone}))];
  for(const [i,action] of route.entries()){
    const response=await post('/api/account/act',who,{clientId,seq:i+1,action});
    expect((await response.json()).ok,'visit '+(action.zone||'apartment'));
  }
  const visitor=await connect(who);
  await visitor.next(is('snapshot'));
  const {x,y}=CUSTODY_POS;
  visitor.send({t:'join',zone:'jail',x,y});
  expect((await visitor.next(is('error'))).code==='locked','refuse arrival inside the cell');
  visitor.send({t:'join',zone:'jail',x,y:y+2});
  visitor.send({t:'move',path:[[x,y+1]]});
  expect((await visitor.next(is('error'))).code==='bad_move','reject walking through the gate');
  visitor.send({t:'move',path:[[x-1,y+2]]});
  visitor.send({t:'resync'});
  const snap=await visitor.next(is('snapshot'));
  const player=snap.players.find(p=>p.pid===snap.you.pid);
  expect(player?.zone==='jail'&&player.x===x-1&&player.y===y+2,'walk along the front of the cell');
  visitor.close();
});

await check('Redacre requires funds and the DA’s clerk charges Ethics only once per request',async()=>{
  const who=email(33);
  let seq=0;
  const act=async(action,n=++seq)=>(await post('/api/account/act',who,{clientId,seq:n,action})).json();
  expect((await act({type:'create_character',name:'Case Visitor'})).ok,'create attorney');
  for (const zone of ['hallway','lobby','street']) expect((await act({type:'set_zone',zone})).ok,'visit '+zone);
  const denied=await act({type:'buy_redacre',cost:0});
  expect(!denied.ok && denied.message.includes('10,000'),'decline a purchase without gold');
  for (const zone of ['attorneys_lobby','prosecutor']) expect((await act({type:'set_zone',zone})).ok,'visit '+zone);
  const insist={type:'insist_clerk'};
  const reply=await act(insist);
  expect(reply.ok && reply.result.loss===75 && reply.state.ethics===25,'apply the disclosure penalty');
  const retry=await act(insist,seq);
  expect(retry.ok && retry.state.ethics===25 && retry.state.incidents.length===1,'replaying the response does not charge twice');
});

await check('Mothership serves two seats at one table and credits a plate only once',async()=>{
  const who=email(42);
  let seq=0;
  const act=async action=>(await post('/api/account/act',who,{clientId,seq:++seq,action})).json();
  expect((await act({type:'create_character',name:'Cafe Guest'})).ok,'create attorney');
  for (const zone of ['hallway','lobby','street','steakhouse'])expect((await act({type:'set_zone',zone})).ok,'visit '+zone);
  const a=await connect(who),b=await connect(email(43));
  await a.next(is('snapshot'));await b.next(is('snapshot'));
  const sit=async(socket,x,table)=>{
    socket.send({t:'join',zone:'steakhouse',x,y:7});
    socket.send({t:'dining',table,action:'sit'});
    return socket.next(msg=>msg.t==='dining'&&msg.visits.some(v=>v.table===table));
  };
  await sit(a,3,1);
  expect((await sit(b,2,5)).visits.length>=2,'two diners at table one');
  await sleep(1750);
  a.send({t:'dining',table:1,action:'order',meal:'tacos'});
  const order=await a.next(msg=>msg.t==='dining'&&msg.visits.some(v=>v.meal==='tacos'));
  const {delivery}=order.visits.find(v=>v.table===1);
  const eat={type:'cafe_eat',delivery};
  const early=await act(eat);
  expect(!early.ok && /fresh plate/.test(early.message),'wait for the server to deliver');
  // Delivery times use the server clock, which can differ from the test runner.
  await sleep(Math.max(0,delivery+1750-early.serverNow));
  const meal=await act(eat);
  expect(meal.ok&&meal.result.cost===0&&meal.state.cafeAt!=null,'free meal credited · '+(meal.message||meal.code||'missing credit'));
  expect(!(await act(eat)).ok,'duplicate plate rejected');
  a.send({t:'dining',table:1,action:'eat'});
  await a.next(msg=>msg.t==='dining'&&msg.visits.some(v=>v.table===1&&v.finished));
  a.close();b.close();
});

// Opt in only in a disposable local firm with a synthetic reviewer.
if(process.env.LAWSCAPE_TEST_REVIEWER)await check('private registry approval and withdrawal update both courts',async()=>{
  const who=email(44),manager=process.env.LAWSCAPE_TEST_REVIEWER;
  const registry=async (account,body)=>(await api('/api/registry',account,{method:'POST',
    headers:{Origin:BASE,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
  expect((await (await post('/api/account/act',who,{clientId,seq:1,action:{type:'create_character',name:'Test Registrant'}})).json()).ok,'create attorney');
  const witness=await connect(email(45));
  const snap=await witness.next(is('snapshot'));
  expect(snap.flags.includes('GB')&&!snap.flags.includes('US-NV'),'starting flags');
  const applied=await registry(who,{op:'submit_license',area:'Nevada',name:'Test Registrant',reference:'https://example.test/registry/42',consent:true});
  expect(applied.ok&&applied.licenses[0].status==='pending','application awaits review');
  const id=applied.licenses[0].id;
  const decide={op:'decide',id,decision:'approved',contactVerified:true,eligible:true};
  expect(!(await registry(who,decide)).ok,'no self approval');
  expect((await registry(manager,decide)).ok,'independent reviewer approval');
  const added=await witness.next(msg=>msg.t==='court_flags'&&msg.flags.includes('US-NV'));
  expect(!JSON.stringify(added).includes('Registrant')&&!added.pid,'flags are anonymous');
  expect((await registry(who,{op:'withdraw',id})).ok,'withdrawal');
  await witness.next(msg=>msg.t==='court_flags'&&msg.seq>added.seq&&!msg.flags.includes('US-NV'));
  witness.close();
});

await check('the firm board lists runs by billable time', async () => {
  const res = await api('/api/board', email(1));
  const body = await res.json();
  expect(res.status === 200 && body.ok && Array.isArray(body.rows) && Array.isArray(body.depo) && typeof body.you === 'string', JSON.stringify(body).slice(0, 200));
});

for (const s of sockets) s.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed${failed.length ? `; FAILED: ${failed.map((r) => r.name).join(', ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
