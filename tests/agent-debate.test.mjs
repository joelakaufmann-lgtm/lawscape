import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, onConnect, onLeave, onMessage, onProgress, snapshotFor } from '../server/room-logic.mjs';
import { PROTOCOL_VERSION } from '../js/online/protocol.js';
import { ZONES } from '../js/world/zones.js';
import { countVotes, debateLine, lastStep, mandates, voteStep } from '../js/data/agent-debate.js';
import { DISTRICT_VISITORS } from '../js/data/mars-court.js';

const chambers = 'judges_chambers';
const trio = ['A', 'B', 'C'];

function session() {
  const room = createRoom();
  let now = 1_000_000, seq = 0;
  function send(cid, t, fields) {
    const frame = JSON.stringify({ v: PROTOCOL_VERSION, t, seq: ++seq, ...fields });
    return onMessage(room, cid, frame, now += 100);
  }
  function enter(cid, zone = chambers, pid = cid) {
    const fx = onConnect(room, { cid, pid, name: 'Counsel ' + pid }, now);
    if (zone) {
      const joined = send(cid, 'join', { zone, ...ZONES[zone].spawn });
      assert.ok(joined.broadcast.some(e => e.msg.t === 'joined'));
    }
    return fx;
  }
  const debate = (cid, op, step, choice) => send(cid, 'debate', { op, step, choice });
  for (const cid of trio) {
    enter(cid);
    debate(cid, 'join');
  }
  function poll() {
    for (let step = 0; step < voteStep; step++) {
      checkViews(debate('A', 'next', step), trio, step + 1);
    }
  }
  return { room, enter, send, debate, poll };
}

// Check all fields of each individual message. Players get only their own
// ballot and the number cast. Bystanders receive no debate updates.
function checkViews(fx, members, step, votes = {}, result = null) {
  assert.ok(!fx.broadcast.some(e => e.msg.t === 'debate'));
  const updates = fx.unicast.filter(e => e.msg.t === 'debate');
  assert.equal(updates.length, members.length);
  for (const cid of members) {
    assert.deepEqual(updates.find(e => e.cid === cid)?.msg, {
      v: PROTOCOL_VERSION, t: 'debate', step, result, vote: votes[cid] ?? null,
      voted: Object.keys(votes).length, size: members.length,
      host: cid === members[0], hostName: 'Counsel ' + members[0],
    });
  }
}

test('all five visiting Justices speak and each mandate and tie has a distinct exchange', () => {
  assert.equal(mandates.length, 3);
  assert.equal(debateLine(voteStep), null);
  assert.match(debateLine(0).text, /AI agent/i);
  const cast = new Set(DISTRICT_VISITORS.map(j => j.justiceId));
  assert.equal(cast.size, 5);
  const branches = new Set();
  for (let branch = 0; branch <= mandates.length; branch++) {
    const speakers = new Set();
    for (let step = 0; step <= lastStep; step++) {
      if (step === voteStep) continue;
      const { justiceId, text } = debateLine(step, branch);
      speakers.add(justiceId);
      assert.ok(text.trim());
      if (step === voteStep + 1) branches.add(text);
    }
    assert.deepEqual(speakers, cast);
    assert.deepEqual(debateLine(lastStep, branch), debateLine(lastStep, 0));
  }
  assert.equal(branches.size, mandates.length + 1);
});

test('only chamber participants share the cursor, and only the host can advance it', () => {
  const { room, enter, debate, send } = session();
  enter('bystander');
  enter('outside', 'supreme_chambers');
  enter('waiting', null);
  for (const cid of ['outside', 'waiting']) {
    const fx = debate(cid, 'join');
    assert.equal(fx.unicast.length, 1);
    assert.equal(fx.unicast[0].cid, cid);
    assert.match(fx.unicast[0].msg.error, /District Court/);
  }
  assert.deepEqual(debate('bystander', 'next', 0).unicast, []);
  checkViews(debate('B', 'next', 0), trio, 0);
  checkViews(debate('A', 'vote', 0, 1), trio, 0);
  checkViews(debate('A', 'next', 0), trio, 1);
  checkViews(debate('A', 'next', 0), trio, 1); // duplicate
  checkViews(debate('A', 'next', 2), trio, 1); // future turn
  checkViews(debate('C', 'join'), trio, 1);
  const late = [...trio, 'bystander'];
  checkViews(debate('bystander', 'join'), late, 1);
  checkViews(send('C', 'debate', { op: 'next', step: 1, host: true, text: 'custom line', vote: 0 }), late, 1);
  assert.ok(!room.conns.get('outside').debate);
});

test('separate rooms keep independent hosts, steps and ballots', () => {
  const first = session(), second = session();
  first.poll();
  checkViews(first.debate('B', 'vote', voteStep, 0), trio, voteStep, { B: 0 });
  checkViews(second.debate('A', 'leave'), ['B', 'C'], 0);
  checkViews(second.debate('B', 'next', 0), ['B', 'C'], 1);
  checkViews(first.debate('A', 'next', voteStep), trio, voteStep + 1, {}, { counts: [1, 0, 0], branch: 0 });
  checkViews(second.debate('C', 'join'), ['B', 'C'], 1);
});

test('malformed operations, steps and choices cannot change or reveal a ballot', () => {
  const { send, debate, poll } = session();
  poll();
  checkViews(debate('A', 'vote', voteStep, 0), trio, voteStep, { A: 0 });
  const invalid = [
    {}, { op: 'restart' }, { op: 'vote', choice: 0 }, { op: 'next', step: lastStep + 1 },
    ...[-1, 0.1, '1', null].map(step => ({ op: 'next', step })),
    ...[undefined, null, true, [1], '2', -1, 1.5, mandates.length].map(choice => ({ op: 'vote', step: voteStep, choice })),
  ];
  for (const message of invalid) {
    const fx = send('A', 'debate', message);
    assert.deepEqual(fx.broadcast, []);
    assert.equal(fx.unicast.length, 1);
    assert.equal(fx.unicast[0].cid, 'A');
    assert.equal(fx.unicast[0].msg.code, 'bad_message');
  }
  checkViews(debate('B', 'join'), trio, voteStep, { A: 0 });
});

test('three private votes can be revised, reveal a split, then clear on restart', () => {
  const { room, enter, debate, poll } = session();
  enter('observer');
  const before = snapshotFor(room, 'observer');
  poll();
  checkViews(debate('A', 'next', voteStep), trio, voteStep); // no default vote
  checkViews(debate('A', 'vote', voteStep, 2), trio, voteStep, { A: 2 });
  checkViews(debate('A', 'vote', voteStep, 0), trio, voteStep, { A: 0 });
  checkViews(debate('B', 'vote', voteStep - 1, 1), trio, voteStep, { A: 0 });
  checkViews(debate('B', 'vote', voteStep, 1), trio, voteStep, { A: 0, B: 1 });
  checkViews(debate('C', 'vote', voteStep, 2), trio, voteStep, { A: 0, B: 1, C: 2 });
  checkViews(debate('C', 'next', voteStep), trio, voteStep, { A: 0, B: 1, C: 2 });
  assert.deepEqual(snapshotFor(room, 'observer'), before);
  const result = { counts: [1, 1, 1], branch: 3 };
  checkViews(debate('A', 'next', voteStep), trio, voteStep + 1, {}, result);
  assert.ok(trio.every(cid => room.conns.get(cid).debate.vote === null));
  assert.deepEqual(snapshotFor(room, 'observer'), before);
  checkViews(debate('B', 'vote', voteStep, 2), trio, voteStep + 1, {}, result);
  const all = [...trio, 'observer'];
  checkViews(debate('observer', 'join'), all, voteStep + 1, {}, result);
  for (let step = voteStep + 1; step < lastStep; step++) {
    checkViews(debate('A', 'next', step), all, step + 1, {}, result);
  }
  checkViews(debate('B', 'next', lastStep), all, lastStep, {}, result);
  checkViews(debate('A', 'next', lastStep), all, 0);
  checkViews(debate('A', 'next', lastStep), all, 0);
});

test('each winning mandate selects the corresponding script, and abstentions do not count', () => {
  assert.equal(countVotes([null, null]), null);
  assert.deepEqual(countVotes([0, null, 2]), { counts: [1, 0, 1], branch: 3 });
  for (const [branch, counts] of [[0, [1, 0, 0]], [1, [0, 2, 1]], [2, [1, 0, 2]]]) {
    const { debate, poll } = session();
    poll();
    debate('A', 'vote', voteStep, branch);
    if (branch !== 0) {
      debate('B', 'vote', voteStep, branch);
      debate('C', 'vote', voteStep, (branch + 1) % 3);
    }
    checkViews(debate('A', 'next', voteStep), trio, voteStep + 1, {}, { counts, branch });
  }
});

test('leaving passes control in debate join order and removes departing ballots', () => {
  const { room, send, debate, poll } = session();
  poll();
  debate('A', 'vote', voteStep, 0);
  debate('B', 'vote', voteStep, 1);
  checkViews(debate('A', 'leave'), ['B', 'C'], voteStep, { B: 1 });
  checkViews(debate('A', 'join'), ['B', 'C', 'A'], voteStep, { B: 1 });
  checkViews(debate('A', 'next', voteStep), ['B', 'C', 'A'], voteStep, { B: 1 });
  checkViews(send('B', 'zone', { zone: 'district_court', ...ZONES.district_court.spawn }), ['C', 'A'], voteStep);
  checkViews(debate('C', 'next', voteStep), ['C', 'A'], voteStep);
  debate('A', 'vote', voteStep, 2);
  const result = { counts: [0, 0, 1], branch: 2 };
  checkViews(debate('C', 'next', voteStep), ['C', 'A'], voteStep + 1, {}, result);
  checkViews(onLeave(room, 'C'), ['A'], voteStep + 1, {}, result);
  checkViews(debate('A', 'next', voteStep + 1), ['A'], voteStep + 2, {}, result);
  checkViews(debate('A', 'leave'), [], 0);
  checkViews(debate('A', 'join'), ['A'], 0);
});

test('a replacement socket or ended run relinquishes the host seat', () => {
  const { room, enter, debate } = session();
  debate('A', 'next', 0);
  checkViews(enter('new socket', chambers, 'A'), ['B', 'C'], 1);
  checkViews(onProgress(room, 'B', { run: { ended: true } }), ['C'], 1);
  assert.ok(debate('B', 'join').unicast[0].msg.error);
  checkViews(debate('C', 'next', 1), ['C'], 2);
});
