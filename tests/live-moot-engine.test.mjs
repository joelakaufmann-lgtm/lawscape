import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { MOOT_CHARS, MOOT_INPUTS } from '../js/data/moot-limits.js';

// Run the unmodified classic scripts as if embedded in game.html. Deliberately
// separate execution from the load event to exercise shared-global races.
async function game(t) {
  const requests = [], fail = new Set();
  const context = createContext({});
  globalThis.window = context.window = context;
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'script');
      return { remove() {} };
    },
    head: {
      append(script) {
        assert.match(script.src, /^assets\/mars\/rehearsal\/[\w/-]+\.js$/);
        const path = script.src.slice('assets/mars/rehearsal/'.length);
        requests.push(path);
        if (fail.delete(path)) return setImmediate(script.onerror);
        const file = new URL('../' + script.src, import.meta.url);
        runInContext(readFileSync(file, 'utf8'), context, { filename: path });
        setImmediate(script.onload);
      },
    },
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  return { requests, fail, ...await import('../js/data/live-moot.js?' + encodeURIComponent(t.name)) };
}

const docket = '25-246';
const pass = { answer: '', pass: true, yieldTime: false };
const branch = { docket, format: 'branch', turn: 460 };

test('case selection loads only the requested materials and recovers from a missing script', async t => {
  const { requests, fail, mootCases, mootPacket } = await game(t);
  assert.deepEqual(requests, []);
  const cases = await mootCases();
  assert.equal(cases.length, 27);
  await assert.rejects(mootPacket('../exchange'), /calendar/);
  await assert.rejects(mootPacket(cases.find(c => c.scheduled).docket, true), /scheduled/);
  assert.deepEqual(requests, ['cases.js']);
  fail.add('briefs/25-246.js');
  await assert.rejects(mootPacket(docket), /Try again/);
  const [a, b] = await Promise.all([mootPacket(docket), mootPacket(docket)]);
  assert.equal(a.packet, b.packet);
  assert.equal(a.record, null);
  assert.deepEqual(requests.sort(), ['briefs/25-246.js', 'briefs/25-246.js', 'cases.js', 'exchange.js', 'hearing.js']);
});

test('competing selections preserve every recorded question, counsel and case pairing', async t => {
  const { mootCases, mootPacket, mootQuestions, mootAdvocate, runMoot } = await game(t);
  const cases = await mootCases();
  const packets = await Promise.all(cases.map(c => mootPacket(c.docket, !c.scheduled)));
  let count = 0;
  for (const [i, { packet, record }] of packets.entries()) {
    const { docket, scheduled } = cases[i];
    assert.equal(packet.docket, docket);
    assert.equal(record?.docket, scheduled ? undefined : docket);
    for (const q of mootQuestions(record)) {
      assert.ok(q.question && q === record.turns[q.n - 1]);
      const advocate = mootAdvocate(packet, q);
      const { step } = runMoot(packets[i], { docket, format: 'branch', turn: q.n, advocate });
      assert.equal(step.question, q.text);
      assert.equal(step.jid, q.jid);
      count++;
    }
  }
  assert.equal(count, 2002);
  assert.equal(window.RECORDING, undefined);
  assert.equal((await mootPacket(docket)).record, null);
});

test('late observers reconstruct the same exercise from counsel’s answers alone', async t => {
  const { mootPacket, runMoot, mootSpeech } = await game(t);
  const data = await mootPacket(docket, true);
  const start = runMoot(data, branch);
  assert.equal(start.step.advocate, data.packet.advocates[2].name);
  assert.equal(start.step.recorded, true);
  assert.equal(mootSpeech(start), data.record.turns[459].text);
  const msg = { ...branch, advocate: 2, inputs: [{ answer: 'The record is complete.' }] };
  const counsel = runMoot(data, msg);
  const observer = runMoot(data, JSON.parse(JSON.stringify(msg)));
  assert.deepEqual(observer, counsel);
  assert.ok(observer.step.follow && !observer.step.recorded);
  assert.equal(observer.history[0].target, 'legal');
  assert.ok(!JSON.stringify(observer).includes(data.record.turns[460].text));
  const alternate = runMoot(data, { ...msg, inputs: [{ answer: 'Additional evidence is necessary.' }] });
  assert.notEqual(alternate.step.question, observer.step.question);
  assert.equal(start.history.length, 0);
});

test('only bench prompts reach the reader, without interpolating player text', async t => {
  const { mootPacket, runMoot, mootSpeech } = await game(t);
  const data = await mootPacket(docket);
  const state = runMoot(data, { docket, format: 'round', advocate: 0,
    inputs: [pass, { answer: 'Section 90(nonpublic)' }] });
  assert.match(state.step.question, /nonpublic/);
  assert.equal(mootSpeech(state), 'Which words in that provision supply your rule?');
  assert.equal(mootSpeech(runMoot(data, { docket, format: 'full', advocate: 'all' })), '');
  assert.equal(mootSpeech({ step: null }), '');
});

test('the simulation handles passes, yield, rebuttal and extra submissions after the last turn', async t => {
  const { mootPacket, runMoot } = await game(t);
  const data = await mootPacket(docket);
  const options = { docket, format: 'full', advocate: 'all', reserve: 5 };
  const state = runMoot(data, { ...options, inputs: Array(60).fill({ ...pass, yieldTime: true }) });
  assert.equal(state.step, null);
  assert.equal(state.history[2].phase, 'round');
  assert.equal(state.history.filter(row => row.phase === 'opening').length, data.packet.advocates.length);
  assert.equal(state.history.at(-1).phase, 'rebuttal');
  assert.equal(state.history.at(-1).remaining, 300);
  const short = runMoot(data, { docket, format: 'short', advocate: 0, inputs: Array(6).fill(pass) });
  assert.equal(short.history.length, 3);
});

test('a mismatched case, unavailable turn, invalid role or malformed submission cannot start a replay', async t => {
  const { mootPacket, runMoot } = await game(t);
  const data = await mootPacket(docket, true);
  const brief = { docket, format: 'short', advocate: 0 };
  assert.throws(() => runMoot({ packet: data.packet }, branch), /recorded question/);
  for (const change of [{ docket: '25-170' }, { turn: 461 }, { turn: -1 }, { advocate: 0 }]) {
    assert.throws(() => runMoot(data, { ...branch, ...change }));
  }
  for (const change of [{ format: 'replay' }, { turn: 460 }, { advocate: 'all' }, { advocate: 9 },
    { inputs: Array(MOOT_INPUTS + 1).fill(pass) }, { inputs: [null] }, { inputs: [{ answer: ' ' }] },
    { inputs: [{ answer: 'no', pass: true }] }, { inputs: [{ answer: 'a'.repeat(MOOT_CHARS + 1) }] }]) {
    assert.throws(() => runMoot(data, { ...brief, ...change }));
  }
});
