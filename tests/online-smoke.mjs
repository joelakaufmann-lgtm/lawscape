#!/usr/bin/env node
// End-to-end smoke test against a local `wrangler dev` (npm run online:dev).
// Not part of `npm test`: it needs the Workers runtime listening on
// http://localhost:8787 with DEV_IDENTITY_EMAIL set in .dev.vars so that
// `?dev_email=` can impersonate several players.

import process from 'node:process';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
import { ZONES } from '../js/world/zones.js';
import { CUSTODY_POS } from '../js/world/east.js';
import { DISTRICT_VISITORS } from '../js/data/mars-court.js';
import { COURT_VERSION } from '../js/data/mock-court.js';
import { voteStep } from '../js/data/agent-debate.js';
import { JUSTICE_SOURCES, justiceCitation } from '../js/data/justice-sources.js';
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

await check('health is public', async () => {
  const res = await fetch(`${BASE}/health`);
  expect(res.status === 200, `status ${res.status}`);
  expect(res.headers.get('content-type')?.includes('application/json'), 'json content type');
  const body = await res.json();
  expect(body.ok === true && body.online === true && body.v === 1, JSON.stringify(body));
  expect(typeof body.justices === 'boolean', 'health.justices reports availability');
});

await check('NPC lessons enforce same-origin JSON, valid roles and safe fallback without Jev', async () => {
  const ask=(body,origin=BASE)=>api('/api/ask-npc',email(1),{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const sample={role:'balam',question:'What is a quorum?'};
  expect((await ask(sample,'https://example.invalid')).status===400,'wrong origin');
  expect((await ask({...sample,role:'unknown'})).status===400,'unknown guide');
  expect((await ask({...sample,question:' '.repeat(5)})).status===400,'empty question');
  const health=await (await fetch(BASE+'/health')).json();
  if(!health.jev)expect((await ask(sample)).status===503,'unconfigured lessons');
});

await check('case searches stay private to the caller and require reviewed terms', async () => {
  const ask=(body,origin=BASE)=>api('/api/ask-clerk',email(1),{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const sample={clerk:'nora',scope:'all',terms:'transportation workers'};
  expect((await ask(sample,'https://example.invalid')).status===400,'wrong origin');
  expect((await ask({...sample,clerk:'outsider'})).status===400,'unknown clerk');
  expect((await ask({...sample,scope:'dockets'})).status===400,'wrong search type');
  expect((await ask({...sample,question:'private notes'})).status===400,'private data rejected');
  const health=await (await fetch(BASE+'/health')).json();
  expect(typeof health.courtListener==='boolean','court search status');
  if(!health.courtListener)for(const clerk of ['nora','mateo']){
    expect((await ask({...sample,clerk})).status===503,'unconfigured searches');
  }
});

await check('regulatory map checks presence and origin before using the account allowance', async () => {
  const who=email('ray');
  let id=0;
  const act=async action=>(await post('/api/account/act',who,{clientId:'ray-'+RUN,seq:++id,action})).json();
  const read=()=>api('/api/regulatory',who);
  const ask=(body,origin=BASE)=>api('/api/regulatory',who,{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body),
  });
  expect((await act({type:'create_character',name:'Map Tester'})).ok,'create map visitor');
  expect((await read()).status===409,'must visit the room');
  for(const zone of ['hallway','lobby','street','lq_lobby','lq_regulatory']){
    expect((await act({type:'set_zone',zone})).ok,'visit '+zone);
  }
  const sample={country:'AU',topic:'overview'};
  expect((await ask(sample,'https://example.invalid')).status===400,'wrong origin');
  expect((await ask({...sample,question:'unapproved text'})).status===400,'extra fields rejected');
  const status=await (await read()).json();
  expect(status.ok&&status.left===3&&status.inFlight===0,'read and validation leave all three searches');
  // This smoke test never supplies a credential. Paid responses, rejections
  // and retries use a mocked MCP transport in regulatory.test.mjs.
  const missing=await ask(sample);
  expect(missing.status===(status.live?400:503),'missing personal key or disabled integration');
  const refusal=await missing.json();
  expect(!refusal.ok&&refusal.code===(status.live?'key_required':'disabled'),'no shared-key or anonymous fallback');
  const after=await (await read()).json();
  expect(after.ok&&after.left===3&&after.inFlight===0,'no reserved slots after refusal');
});

await check('me reports the dev identity', async () => {
  const res = await api('/api/me', email(1));
  expect(res.status === 200, `status ${res.status}`);
  const body = await res.json();
  expect(body.ok === true && body.email === email(1), JSON.stringify(body));
});

await check('BarMail persists all 56 jurisdiction assignments without changing account scores', async () => {
  const who = email('barmail');
  let seq = 0;
  const act = async action => {
    const res = await post('/api/account/act', who, {clientId:'mail-'+RUN,seq:++seq,action});
    const body = await res.json();
    expect(res.ok && body.ok, action.type+' '+res.status+' '+body.code);
    return body.state;
  };
  const start = await act({type:'create_character', name:'Office Tester', gender:'female', appearance:{skin:3}});
  for (const {code} of ETHICS_ATLAS.places) {
    const player = await act({type:'set_practice_pack',id:code});
    expect(player.practicePack === code, code+' assignment');
    expect(player.gold === start.gold && player.ethics === start.ethics && player.casesDone === 0, code+' score');
  }
  const saved = await (await api('/api/account/state',who)).json();
  expect(saved.state.practicePack === ETHICS_ATLAS.places.at(-1).code, 'saved assignment');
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

await check('the retired Holmes routes refuse both status and questions', async () => {
  expect((await api('/api/ask-holmes',email(1))).status === 404,'status removed');
  expect((await post('/api/ask-holmes',email(1),{})).status === 404,'submission removed');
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

await check('three players debate AI delegation, split the vote and hand off the host', async () => {
  const trio = [];
  const view = (socket, match) => socket.next(msg => msg.t === 'debate' && match(msg));
  const views = match => Promise.all(trio.map(socket => view(socket, match)));
  try {
    for (const slot of [71,72,73]) {
      const socket = await connect(email(slot));
      trio.push(socket);
      await socket.next(is('snapshot'));
      socket.send({ t: 'join', zone: 'judges_chambers', ...ZONES.judges_chambers.spawn });
      socket.send({ t: 'debate', op: 'join' });
      const members = await views(msg => msg.size === trio.length);
      expect(members.every((m, i) => m.host === (i === 0) && m.step === 0), 'one host');
    }
    for (let step = 0; step < voteStep; step++) {
      trio[0].send({ t: 'debate', op: 'next', step });
      await views(msg => msg.step === step + 1);
    }
    trio.forEach((socket, choice) => socket.send({ t: 'debate', op: 'vote', choice, step: voteStep }));
    const ballots = await views(msg => msg.voted === 3);
    expect(ballots.every((m, i) => m.vote === i && !m.result), 'votes private until reveal');
    trio[0].send({ t: 'debate', op: 'next', step: voteStep });
    const results = await views(msg => msg.step === voteStep + 1);
    expect(results.every(m => m.result.counts.join() === '1,1,1' && m.vote === null), 'same split decision');
    trio[0].close();
    const host = await view(trio[1], m => m.size === 2 && m.host);
    trio[1].send({ t: 'debate', op: 'next', step: host.step });
    await view(trio[2], msg => msg.step === voteStep + 2);
  } finally {
    for (const socket of trio) socket.close();
  }
});

await check('ask-justice requires identity, same origin, an active player and a live socket in the selected Justice’s room', async () => {
  const origin = new URL(BASE).origin;
  const who = email(61);
  const path = '/api/ask-justice';
  const payload = { justiceId: 'scj-106', share:'firm', question: 'Firm question ' + RUN, requestId: 'justice-' + RUN };
  const send = (player = who, body = payload, from = origin) => api(path, player, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: from }, body: JSON.stringify(body),
  });
  const health = await (await fetch(BASE + '/health')).json();
  expect((await send('invalid')).status === 401, 'authentication');
  expect((await send(who, payload, 'https://example.org')).status === 400, 'origin');
  expect((await send(who, { ...payload, email: who })).status === 400, 'no extra fields');
  expect((await send(who,{...payload,share:undefined})).status === 400, 'legacy private request refused');
  const closed = await send();
  expect(closed.status === (health.justices ? 409 : 503), 'closed or disabled');
  if (!health.justices) {
    expect((await closed.json()).code === 'disabled', 'reading only');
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
  const visitor = await connect(who), observer = await connect(email(62)), away = await connect(email(63));
  try {
    const visitorInfo=await visitor.next(is('snapshot'));
    await observer.next(is('snapshot'));
    await away.next(is('snapshot'));
    away.send({t:'join',zone:'office',x:6,y:10});
    visitor.send({ t: 'join', zone: 'courtroom', x: 12, y: 19 });
    observer.send({ t: 'join', zone: 'courtroom', x: 12, y: 18 });
    await sleep(200);
    visitor.send({ t: 'chat', text: 'Ready for recess' });
    await observer.next(msg => msg.t === 'chat' && msg.text === 'Ready for recess');
    const res = await send(), body = await res.json();
    expect(body.ok && body.stub && body.requestId === payload.requestId && body.justiceId === payload.justiceId, 'source reply ' + res.status);
    expect(res.headers.get('Cache-Control') === 'no-store' && body.source?.short === 'Starbucks', 'uncached response');
    async function pair(result,question) {
      for(const socket of [visitor,observer,away]){
        const exchange=await socket.next(is('justice'));
        expect(exchange.pid===visitorInfo.you.pid && exchange.name==='Recess Visitor', 'speaker identified by server');
        expect(exchange.requestId===result.requestId && exchange.text===result.text && exchange.stub, 'paired once for each recipient');
        expect(exchange.question===question && exchange.source?.url===result.source.url && exchange.justiceId===result.justiceId,'question and citation');
        expect(!JSON.stringify(exchange).includes('@example.com'),'no account identifiers');
      }
    }
    await pair(body,payload.question);
    expect((await send(who,{...payload,suggestion:0})).status===400,'obsolete suggestion index refused');
    const replay = await send();
    expect(replay.status === 409 && (await replay.json()).code === 'duplicate', 'do not dispatch twice');
    const roberts={...payload,justiceId:'scj-109',requestId:'chief-'+RUN};
    expect((await send(who,roberts)).status===409,'the Chief is in chambers during the first recess');
    let seq=actions.length;
    async function move(zone) {
      const response=await post('/api/account/act',who,{clientId,seq:++seq,action:{type:'set_zone',zone}});
      const result=await response.json();
      expect(result.ok,'travel to '+zone+' '+(result.error||''));
      const {x,y}=ZONES[zone].spawn;
      visitor.send({t:'zone',zone,x,y,inst:0});
      await sleep(150);
    }
    await move('supreme_chambers');
    const chief=await (await send(who,roberts)).json();
    expect(chief.ok && chief.stub,'Chief Justice receives visitors in chambers '+chief.code);
    await pair(chief,roberts.question);
    for(const zone of ['courtroom','great_hall','street','district_court','judges_chambers'])await move(zone);
    for (const {justiceId} of DISTRICT_VISITORS) {
      const question='What should I check in the record?';
      const result=await (await send(who,{...payload,justiceId,question,requestId:justiceId+'-guest-'+RUN})).json();
      const opening=justiceCitation(justiceId,Object.keys(JUSTICE_SOURCES[justiceId].passages)[0]);
      expect(result.ok && result.stub && result.justiceId===justiceId && result.source?.url===opening.url &&
        result.source.quote===opening.quote,'District Court visitor '+justiceId+' '+result.code);
      await pair(result,question);
    }
    const saved = await (await api('/api/account/state', who)).text();
    await sleep(150);
    expect(!saved.includes(payload.question) && !saved.includes(body.text) && !saved.includes(chief.text),'transcript excluded from save');
    for(const socket of [visitor,observer,away])expect(!socket.inbox.some(is('justice')),'no extra exchange');
  } finally { visitor.close(); observer.close(); away.close(); }
});

await check('jury moderator checks the closed record and shares the panel with the gallery', async()=>{
  const origin=new URL(BASE).origin;
  if (!['localhost','127.0.0.1','[::1]'].includes(new URL(BASE).hostname) ||
      !(await (await fetch(BASE+'/health')).json()).justicesStub) return;
  const host=email(71), observer=email(72), zone='district_court';
  const judge='scj-107', moves=['direct','seen','limit','defendant','receipt','gap'];
  const ask=(who,session,id)=>api('/api/jury',who,{method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({session,focus:'still',requestId:'panel-'+RUN+'-'+id,...(session?{}:{judge,moves})})});
  for(const who of [host,observer]){
    let seq=0;
    for(const action of [{type:'create_character',name:'Jury Scout'},...['hallway','lobby','street',zone].map(zone=>({type:'set_zone',zone}))])
      expect((await (await post('/api/account/act',who,{clientId,seq:++seq,action})).json()).ok,'entered court');
  }
  const lead=await connect(host), gallery=await connect(observer);
  try {
    for(const s of [lead,gallery]){
      await s.next(is('snapshot'));
      s.send({t:'join',zone,...ZONES[zone].spawn});
    }
    const practice=(s,op,args={})=>s.send({t:'practice',version:COURT_VERSION,op,...args});
    practice(lead,'host',{judge});
    const {session,state:initial}=await lead.next(is('practice'));
    expect(session,'hosted');
    practice(gallery,'watch');
    await gallery.next(is('practice'));
    await lead.next(is('practice'));
    expect((await ask(host,session,1)).status===409,'no premature jury');
    for(const [rev,move] of moves.entries()){
      practice(lead,[2,3,5].includes(rev)?'substitute':'move',{move,rev,session});
      const msg=await lead.next(is('practice'));
      expect(msg.state?.rev===rev+1,'advance '+move+' '+msg.error);
    }
    expect((await ask(observer,session,2)).status===409,'read-only gallery');
    const response=await ask(host,session,3);
    expect(response.ok && (await response.json()).jury.stub,'local moderator');
    const shared=await gallery.next(msg=>msg.t==='practice'&&!!msg.state?.jury);
    expect(shared.state.jury.focus==='still','panel shared');
    const seats=initial.panel.seats;
    expect(seats.length===11&&new Set(seats).size===11,'nine plus two');
    expect(JSON.stringify(seats)===JSON.stringify(shared.state.panel.seats),'unchanged shared panel');
    practice(gallery,'panel',{move:'alternate',session,rev:shared.state.rev});
    expect((await gallery.next(m=>m.t==='practice'&&m.error)).error.includes('gallery'),'gallery cannot replace a juror');
    practice(lead,'panel',{move:'alternate',session,rev:shared.state.rev});
    const replacement=await gallery.next(m=>m.t==='practice'&&m.state?.panel?.excused.length===1);
    expect(replacement.state.panel.seats.length===10&&replacement.state.panel.seats.slice(0,9).includes(seats[9]),'first alternate seated');
    expect((await ask(host,session,4)).status===409,'already convened');
    practice(lead,'end',{session});
    await lead.next(msg=>msg.t==='practice'&&msg.closed);
    expect((await ask(host,null,5)).ok,'private trial replay');
  } finally {lead.close();gallery.close();}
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
  expect((await act({type:'set_zone',zone:'attorneys_lobby'})).ok,'visit reception');
  const enter={type:'set_zone',zone:'prosecutor'};
  expect(!(await act(enter)).ok,'a conscious choice is required');
  const confirmed={...enter,enterMeeting:true};
  const reply=await act(confirmed);
  expect(reply.ok && reply.result.meetingLoss===50 && reply.state.ethics===50,'confirmed entry costs 50');
  const retry=await act(confirmed,seq);
  expect(retry.ok && retry.state.ethics===50 && retry.state.incidents.length===1,'a retry does not charge twice');
  const repeat=await act(confirmed);
  expect(repeat.ok && repeat.state.ethics===50,'no second penalty in the office');
  const clerk=await act({type:'insist_clerk'});
  expect(clerk.ok && clerk.state.ethics===0 && clerk.state.incidents.length===2,'pressing the clerk remains a separate choice');
});

await check('career press decisions persist after leaving MBC and only the first disclosure costs Ethics',async()=>{
  const who=email('press');
  let id=0;
  const act=async action=>(await post('/api/account/act',who,{clientId:'press-'+RUN,seq:++id,action})).json();
  const created=await act({type:'create_character',name:'Office Counsel',career:'in-house'});
  expect(created.ok && created.state.career==='in-house','career saved');
  for(const zone of ['hallway','lobby','street','newsroom'])expect((await act({type:'set_zone',zone})).ok,'visit '+zone);
  const statement={type:'press_statement',role:'in-house',quote:'privileged'};
  const first=await act(statement);
  expect(first.ok && first.state.ethics===55 && first.result.loss===45,'disclosure cost');
  expect((await act({type:'set_zone',zone:'street'})).ok,'leave the newsroom');
  expect(!(await act(statement)).ok,'no press interview in the street');
  expect((await act({type:'set_zone',zone:'newsroom'})).ok,'return to MBC');
  const again=await act(statement);
  expect(again.ok && again.state.ethics===55 && again.result.repeat,'no second penalty');
  expect((await act({type:'choose_career',career:'defense'})).ok,'switch to defense');
  const kept=await act({type:'press_statement',role:'defense',quote:'decline'});
  expect(kept.ok && kept.state.ethics===55 && kept.state.mineral.statements['in-house']==='privileged','previous interview retained');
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
if(process.env.LAWSCAPE_TEST_REVIEWER)await check('private registry checks presence before an optional jurisdiction signature and removes it on withdrawal',async()=>{
  const who=email(44),manager=process.env.LAWSCAPE_TEST_REVIEWER;
  const registry=async (account,body)=>(await api('/api/registry',account,{method:'POST',
    headers:{Origin:BASE,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
  expect((await (await post('/api/account/act',who,{clientId,seq:1,action:{type:'create_character',name:'Test Registrant'}})).json()).ok,'create attorney');
  const witness=await connect(email(45));
  const snap=await witness.next(is('snapshot'));
  const stable=msg=>msg.flags?.join(',')==='US,CA,GB,HK';
  expect(stable(snap),'starting flags');
  const applied=await registry(who,{op:'submit_license',area:'Nevada',name:'Test Registrant',reference:'https://example.test/registry/42',consent:true});
  expect(applied.ok&&applied.licenses[0].status==='pending','application awaits review');
  const id=applied.licenses[0].id;
  const decide={op:'decide',id,decision:'approved',contactVerified:true,eligible:true};
  expect(!(await registry(who,decide)).ok,'no self approval');
  expect((await registry(manager,decide)).ok,'independent reviewer approval');
  witness.send({t:'resync'});
  expect(stable(await witness.next(is('snapshot'))),'wall after approval');
  const sign={op:'sign_ledger',id,signed:true};
  expect(!(await registry(who,{...sign,atBar:true})).ok,'remote signature declined');
  let n=1;
  for(const zone of ['hallway','lobby','street','registry']){
    const result=await post('/api/account/act',who,{clientId,seq:++n,action:{type:'set_zone',zone}});
    expect((await result.json()).ok,'reach '+zone);
  }
  expect(!(await registry(who,sign)).ok,'a saved location alone is insufficient');
  const visitor=await connect(who);
  await visitor.next(is('snapshot'));
  visitor.send({t:'join',zone:'registry',...ZONES.registry.spawn});
  visitor.send({t:'resync'});
  await visitor.next(is('snapshot'));
  expect((await registry(who,sign)).ok,'confirmed Bar visit');
  const displayed=await witness.next(msg=>msg.t==='visitor_ledger'&&msg.areas.includes('Nevada'));
  expect(Object.keys(displayed).sort().join(',')==='areas,seq,t,v','public entry has no identifiers');
  const entries=await registry(email(45),{op:'ledger'});
  expect(entries.areas.includes('Nevada')&&Object.keys(entries).length===2,'ledger contains jurisdictions only');
  expect((await registry(who,{op:'withdraw',id})).ok,'withdrawal');
  await witness.next(msg=>msg.t==='visitor_ledger'&&msg.seq>displayed.seq&&!msg.areas.includes('Nevada'));
  visitor.close();
  witness.send({t:'resync'});
  expect(stable(await witness.next(is('snapshot'))),'wall after withdrawal');
  expect(!witness.inbox.some(is('court_flags')),'no jurisdiction broadcast');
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
