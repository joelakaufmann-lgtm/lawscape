import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mootAdvocate, mootQuestions } from '../js/data/live-moot.js';
import { GALLERY_SEATS } from '../js/data/gallery.js';
import { COURT_VERSION } from '../js/data/mock-court.js';
import { ZONES } from '../js/world/zones.js';
import { LIMITS, PROTOCOL_VERSION } from '../js/online/protocol.js';
import { newRoom, applyRoomMessage } from '../js/online/room.js';
import { createRoom, onConnect, onLeave, onMessage, onProgress, snapshotFor, sweepIdle } from '../server/room-logic.mjs';
import { mootTurns } from '../server/live-moot.mjs';

const start = { op: 'start', docket: '25-246', format: 'branch', advocate: 2, turn: 460 };
const packet = (fx, cid, t = 'moot') => fx.unicast.find(m => m.cid === cid && m.msg.t === t)?.msg;
const tile = ({ x, y }) => ({ x, y });

function court() {
  const room = createRoom();
  let now = 100_000;
  const send = (cid, t, fields = {}) => onMessage(room, cid,
    JSON.stringify({ v: PROTOCOL_VERSION, t, ...fields }), now += 100);
  const action = (cid, op, extra = {}) => send(cid, 'moot', { op, id: room.moot?.id, ...extra });
  const enter = (cid, zone = 'courtroom', pid = cid) => {
    const fx = onConnect(room, { cid, pid, name: 'Attorney ' + pid }, now);
    send(cid, 'join', { zone, ...ZONES[zone].spawn });
    return packet(fx, cid, 'snapshot');
  };
  enter('host');
  enter('guest');
  enter('other', 'great_hall');
  return { room, send, action, enter, time: () => now };
}

test('the Worker index matches every eligible recorded question and advocate in the pinned catalog', () => {
  const read = file => JSON.parse(readFileSync(new URL('../assets/mars/rehearsal/' + file + '.js', import.meta.url),
    'utf8').trim().replace(/^[^=]+=/, '').replace(/;$/, ''));
  const expected = {};
  for (const { docket, scheduled } of read('cases')) {
    const packet = read('briefs/' + docket);
    const questions = scheduled ? [] : mootQuestions(read('recordings/' + docket));
    expected[docket] = packet.advocates.map((_, i) => questions.filter(q => mootAdvocate(packet, q) === i).map(q => q.n));
    assert.equal(expected[docket].flat().length, questions.length);
  }
  assert.deepEqual(mootTurns, expected);
});

test('only counsel and opt-in spectators receive submitted answers, including on late join and resync', () => {
  const { room, send, action, enter, time } = court();
  const client = newRoom();
  applyRoomMessage(client, snapshotFor(room, 'guest', time()));
  const begun = send('host', 'moot', { ...start, inputs: [{ answer: 'private draft' }], name: 'Imposter' });
  assert.deepEqual(packet(begun, 'host').moot.inputs, []);
  assert.equal(packet(begun, 'other').moot.name, 'Attorney host');
  assert.equal(packet(begun, 'other').moot.inputs, undefined);
  assert.ok(!JSON.stringify(begun).includes('private draft'));
  assert.deepEqual(tile(room.conns.get('host')), { x: 12, y: 6 });
  assert.equal(room.conns.get('host').activity, null);
  applyRoomMessage(client, packet(begun, 'guest'));
  for (const { msg } of begun.broadcast) applyRoomMessage(client, msg);
  assert.deepEqual(tile(client.players.host), { x: 12, y: 6 });
  assert.equal(client.moot.inputs, undefined);
  const first = action('host', 'submit', { rev: 0, answer: '  Grant\n  the\u0000writ. ', question: 'Injected', jid: 'fake' });
  assert.deepEqual(first.unicast.map(m => m.cid), ['host']);
  assert.equal(first.broadcast.length, 0);
  assert.equal(packet(send('guest', 'resync'), 'guest', 'snapshot').moot.inputs, undefined);
  assert.equal(enter('late').moot.inputs, undefined);
  const watched = action('guest', 'watch');
  applyRoomMessage(client, packet(watched, 'guest'));
  assert.deepEqual(client.moot.inputs, [{ answer: 'Grant the writ.', pass: false, yieldTime: false }]);
  assert.equal(client.moot.rev, 1);
  assert.equal(room.conns.get('guest').activity, 'sitting');
  assert.deepEqual(tile(room.conns.get('guest')), GALLERY_SEATS[0]);
  assert.deepEqual(packet(action('late', 'watch'), 'late').moot.inputs, client.moot.inputs);
  action('guest', 'watch');
  assert.deepEqual(room.moot.watchers.map(w => w.seat), [0, 1]);
  const second = action('host', 'submit', { rev: 1, pass: true, yieldTime: true });
  assert.deepEqual(second.unicast.map(m => m.cid), ['host', 'guest', 'late']);
  applyRoomMessage(client, packet(send('guest', 'resync'), 'guest', 'snapshot'));
  assert.deepEqual(client.moot.inputs[1], { answer: '', pass: true, yieldTime: true });
  assert.equal(client.moot.rev, 2);
  const left = action('guest', 'leave');
  applyRoomMessage(client, packet(left, 'guest'));
  assert.equal(client.moot.inputs, undefined);
  assert.equal(client.moot.watchers[0].seat, 1);
  assert.deepEqual(tile(room.conns.get('guest')), ZONES.courtroom.spawn);
  assert.equal(packet(action('host', 'submit', { rev: 2, answer: 'Next' }), 'guest'), undefined);
  applyRoomMessage(client, packet(action('host', 'end'), 'guest'));
  assert.equal(client.moot, null);
  assert.equal(room.moot, null);
  assert.deepEqual(tile(room.conns.get('host')), ZONES.courtroom.spawn);
  assert.deepEqual(tile(room.conns.get('late')), ZONES.courtroom.spawn);
});

test('the lectern is exclusive, resists stale and forged submissions, and accepts multilingual answers', () => {
  const { room, send, action } = court();
  const reject = (cid, op, fields) => assert.ok(packet(action(cid, op, fields), cid, 'moot_error')?.message);
  reject('other', 'start', start);
  for (const bad of [{ docket: '00-000' }, { advocate: 'all' }, { advocate: 0 }, { turn: 1 },
    { format: 'short' }, { docket: '25-1223' }, { reserve: 6 }, { turn: null }]) {
    reject('host', 'start', { ...start, ...bad });
  }
  send('host', 'moot', start);
  const id = room.moot.id;
  reject('other', 'watch');
  reject('guest', 'start', start);
  reject('guest', 'leave');
  action('guest', 'watch');
  reject('guest', 'submit', { rev: 0, answer: 'Fake' });
  reject('guest', 'end');
  for (const bad of [{ rev: undefined }, { rev: 1 }, { pass: true }, { answer: '\u0001 ' },
    { answer: 'x'.repeat(LIMITS.mootChars + 1) }, { answer: 1 }, { yieldTime: 'yes' }]) {
    reject('host', 'submit', { rev: 0, answer: 'Bad', ...bad });
  }
  const answer = '法'.repeat(LIMITS.mootChars);
  action('host', 'submit', { rev: 0, answer });
  reject('host', 'submit', { rev: 0, answer });
  assert.deepEqual(room.moot.inputs, [{ answer, pass: false, yieldTime: false }]);
  send('host', 'move', { path: [[12, 7]] });
  send('guest', 'stand');
  send('host', 'zone', { zone: 'courtroom', ...ZONES.courtroom.spawn });
  assert.deepEqual(tile(room.conns.get('host')), { x: 12, y: 6 });
  assert.equal(room.conns.get('guest').activity, 'sitting');
  action('host', 'end');
  send('host', 'moot', { op: 'start', format: 'full', docket: '25-1223', advocate: 'all', reserve: 0 });
  assert.notEqual(room.moot.id, id);
  reject('host', 'end', { id });
  reject('host', 'submit', { id, rev: 0, pass: true });
  assert.equal(room.moot.inputs.length, 0);
  assert.equal(room.moot.reserve, 0);
});

test('counsel departure, replacement, idle timeout and disbarment free the gallery and purge history', () => {
  for (const reason of ['leave','zone','disconnect','replace','disbar','timeout','lost']) {
    const { room, send, action, enter, time } = court();
    send('host', 'moot', start);
    action('guest', 'watch');
    action('host', 'submit', { rev: 0, answer: 'Submitted.' });
    room.mootDirty = false;
    switch (reason) {
      case 'leave': action('host', 'leave'); break;
      case 'zone': send('host', 'zone', { zone: 'great_hall', ...ZONES.great_hall.spawn }); break;
      case 'disconnect': onLeave(room, 'host', 'left', time()); break;
      case 'replace': assert.equal(enter('new', 'courtroom', 'host').moot, null); break;
      case 'disbar': onProgress(room, 'host', { run: { ended: true } }); break;
      case 'lost': room.conns.delete('host'); sweepIdle(room, time()); break;
      case 'timeout': {
        const expiry = time() + 20 * 60_000;
        sweepIdle(room, expiry - 1, () => expiry);
        assert.ok(room.moot);
        sweepIdle(room, expiry, () => expiry);
      }
    }
    assert.equal(room.moot, null, reason);
    assert.equal(room.mootDirty, true, reason);
    assert.equal(room.conns.get('guest').mootRole, undefined, reason);
    assert.equal(room.conns.get('guest').activity, null, reason);
    assert.deepEqual(tile(room.conns.get('guest')), ZONES.courtroom.spawn, reason);
  }
});

test('watchers cannot silently rejoin on a replacement socket or after changing zones', () => {
  const { room, send, action, enter, time } = court();
  send('host', 'moot', start);
  action('guest', 'watch');
  action('host', 'submit', { rev: 0, answer: 'Submitted.' });
  const reconnected = enter('new', 'courtroom', 'guest');
  assert.equal(reconnected.moot.inputs, undefined);
  assert.deepEqual(room.moot.watchers, []);
  action('new', 'watch');
  send('new', 'zone', { zone: 'great_hall', ...ZONES.great_hall.spawn });
  assert.equal(snapshotFor(room, 'new', time()).moot.inputs, undefined);
  assert.deepEqual(room.moot.watchers, []);
});

test('recordings and shared Supreme Court practices cannot overtake a live argument or vice versa', () => {
  const { room, send, action } = court();
  const request = () => send('other', 'zone', { zone: 'courtroom', ...ZONES.courtroom.spawn, hearing: true });
  const practice = () => send('guest', 'practice', { op: 'host', judge: 'scj-107', version: COURT_VERSION });
  send('host', 'moot', start);
  assert.ok(packet(request(), 'other', 'moot_error'));
  assert.equal(room.conns.get('other').zone, 'courtroom');
  assert.ok(!room.conns.get('other').hearing);
  assert.ok(packet(practice(), 'guest', 'practice').error);
  action('host', 'end');
  practice();
  assert.ok(room.practices.courtroom);
  assert.ok(packet(send('host', 'moot', start), 'host', 'moot_error'));
  send('guest', 'zone', { zone: 'great_hall', ...ZONES.great_hall.spawn });
  assert.equal(room.practices.courtroom, undefined);
  send('other', 'zone', { zone: 'great_hall', ...ZONES.great_hall.spawn });
  request();
  assert.ok(room.conns.get('host').hearing);
  assert.ok(packet(send('host', 'moot', start), 'host', 'moot_error'));
  assert.equal(room.moot, null);
});

test('the action history is bounded even if a sender keeps submitting passes', () => {
  const { room, send, action } = court();
  send('host', 'moot', start);
  for (let rev = 0; rev < LIMITS.mootInputs; rev++) action('host', 'submit', { rev, pass: true });
  assert.match(packet(action('host', 'submit', { rev: LIMITS.mootInputs, pass: true }), 'host', 'moot_error').message, /limit/);
  assert.equal(room.moot.inputs.length, LIMITS.mootInputs);
});

test('personal recess stays at the courtroom through a live argument and ends on departure', () => {
  const { room, send, action } = court();
  const host=room.conns.get('host'), guest=room.conns.get('guest');
  send('host','recess',{active:true});
  const called=host.recessAt;
  assert.ok(called);
  assert.equal(guest.recessAt,undefined);
  send('host','moot',start);
  action('guest','watch');
  send('guest','recess',{active:true});
  assert.equal(guest.recessAt,undefined);
  action('host','end');
  assert.equal(room.moot,null);
  assert.equal(host.recessAt,called);
  send('host','recess',{active:false});
  assert.equal(host.recessAt,undefined);
  send('host','recess',{active:true});
  send('host','zone',{zone:'great_hall',...ZONES.great_hall.spawn});
  assert.equal(host.zone,'great_hall');
  assert.equal(host.recessAt,undefined);
  send('host','recess',{active:true});
  assert.equal(host.recessAt,undefined);
});
