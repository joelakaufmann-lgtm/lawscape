import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { MARS_JUSTICES } from '../js/data/mars-court.js';
import { MINUTE_MS } from '../js/day.js';
import { JUSTICE_QUESTIONS, preparedAnswer } from '../js/data/justice-questions.js';
import { JUSTICE_SOURCES, justiceCitation } from '../js/data/justice-sources.js';
import { evidenceFor, sourceFor, justiceRequest, validateJusticeRequest, parseJusticeResponse,
  justicesEnabled, justiceStub } from '../server/justice-logic.mjs';
import { handleJustice } from '../server/justice.mjs';
import { canVisitJustice, installJusticeQuota, reserveJusticeQuota } from '../server/justice-quota.mjs';

const input = { justiceId: 'scj-106', question: 'Suppose the AI has only one report?', requestId: 'request_123456789' };
const env = { JUSTICES_API_KEY: 'model-test-only', JUSTICES_MODEL: 'model-test' };
const argument = { mode: 'analogy', passageId: 'factors', text: 'I would argue that one alert alone does not establish the likelihood of irreparable harm.' };
const wrap = data => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(data) }] });
const parse = data => parseJusticeResponse(input.justiceId, wrap(data));

test('each seat has two case questions, two hypotheticals and an AI pair with authentic source records', () => {
  assert.equal(new Set(MARS_JUSTICES.map(j => j.justiceId)).size, 9);
  let replies = 0, writings = 0, passages = 0;
  const cases = new Set();
  for (const { justiceId: id, surname } of MARS_JUSTICES) {
    const source = JUSTICE_SOURCES[id], groups = JUSTICE_QUESTIONS[id];
    assert.equal(source.surname, surname);
    assert.deepEqual(Object.keys(groups), ['turns', 'hypotheticals', 'aiCases']);
    const seen = new Set();
    for (const [name, turns] of Object.entries(groups)) {
      assert.equal(turns.length, 2);
      for (const turn of turns) {
        const reply = preparedAnswer(id, ' ' + turn.q + '\n');
        assert(turn.q && turn.q.length <= 500 && !seen.has(turn.q));
        seen.add(turn.q);
        assert.equal(reply.text, turn.a);
        assert.equal(reply.mode, name === 'turns' ? 'record' : 'analogy');
        assert.equal(reply.text.startsWith('I would argue that '), name !== 'turns');
        assert.doesNotMatch(reply.text, /[“”"]/);
        const cite = justiceCitation(id, reply.passageId);
        assert.equal(cite.credit, source.credit);
        assert.equal(cite.caption, source.caption);
        assert.equal(cite.quote, source.passages[turn.passage].quote);
        replies++;
      }
    }
    assert.equal(preparedAnswer(id, groups.aiCases[0].q + ' Another fact.'), null);
    const keys = new Set();
    for (const w of evidenceFor(id)) {
      assert(w.title && w.scope && w.role && w.dockets.length);
      cases.add(w.title);
      writings++;
      for (const [pid, quote] of Object.entries(w.passages)) {
        assert(!keys.has(pid));
        keys.add(pid);
        const record = sourceFor(id, pid);
        assert(quote && quote === record.quote && w.role === record.credit);
        assert.match(record.url, /^https:\/\/www\.(supremecourt|govinfo)\.gov\/.+\.pdf#page=\d+$/);
        assert.match(record.pin, /p\. \d+/);
        passages++;
      }
    }
  }
  assert.deepEqual([replies, writings, passages, cases.size], [54, 54, 63, 33]);
});

test('Thomas changes the argument with the facts and the Muldrow robots distinguish the two opinions', () => {
  const [first, second] = JUSTICE_QUESTIONS['scj-106'].aiCases;
  assert.notEqual(first.a, second.a);
  assert.equal(first.passage, second.passage);
  const kagan = JUSTICE_QUESTIONS['scj-112'].hypotheticals[0];
  const kavanaugh = JUSTICE_QUESTIONS['scj-114'].hypotheticals[0];
  assert.equal(kagan.q, kavanaugh.q);
  assert.notEqual(kagan.a, kavanaugh.a);
  const majority = justiceCitation('scj-112', kagan.passage);
  const separate = justiceCitation('scj-114', kavanaugh.passage);
  assert.equal(majority.caption, separate.caption);
  assert.equal(majority.credit, 'Opinion of the Court');
  assert.match(separate.credit, /Concurrence/);
  assert.notEqual(majority.quote, separate.quote);
});

test('the Worker accepts just the selected seat, a bounded question and a replay token', () => {
  assert.deepEqual(validateJusticeRequest({ ...input, question: '  ' + input.question + '  ' }), input);
  for (const change of [{ justiceId: '__proto__' }, { justiceId: 'Thomas' }, { requestId: 'short' },
    { question: ' ' }, { question: [] }, { question: 'a'.repeat(501) }, { question: '\0' },
    { history: [] }, { email: 'spoof@example.org' }, { model: 'override' }]) {
    assert.equal(validateJusticeRequest({ ...input, ...change }), null);
  }
  assert(!justicesEnabled({ ANTHROPIC_API_KEY: 'holmes-only' }));
  assert(!justicesEnabled({ ...env, JUSTICES_ENABLED: '0' }));
  assert(!justicesEnabled({ JUSTICES_API_KEY: '  ' }));
  assert(!justiceStub({ JUSTICES_STUB: '1', ACCESS_AUD: 'production', DEV_IDENTITY_EMAIL: 'test@example.org' }));
  assert(justicesEnabled(env));
});

test('each model request receives only that Justice’s materials and the current question', () => {
  for (const { justiceId } of MARS_JUSTICES) {
    const params = justiceRequest(env, { ...input, justiceId });
    assert.equal(params.model, env.JUSTICES_MODEL);
    assert(!JSON.stringify(params).includes(env.JUSTICES_API_KEY));
    assert.deepEqual(params.messages, [{ role: 'user', content: JSON.stringify({ question: input.question }) }]);
    assert(!params.system.includes(input.question));
    assert(params.system.includes(JUSTICE_SOURCES[justiceId].title));
    const example = JUSTICE_QUESTIONS[justiceId].aiCases[0];
    assert(params.system.includes(example.q));
    assert(params.system.includes(example.a));
    assert.equal(parseJusticeResponse(justiceId, wrap(preparedAnswer(justiceId, example.q))).mode, 'analogy');
    assert.deepEqual(JSON.parse(params.system.split('Reviewed writings:\n')[1]), evidenceFor(justiceId));
    assert.equal(params.output_config.format.schema.additionalProperties, false);
    assert.deepEqual(params.output_config.format.schema.properties.passageId.enum,
      ['', ...evidenceFor(justiceId).flatMap(w => Object.keys(w.passages))]);
  }
});

test('an original AI analogy may use the exact caption of the selected case but cannot invent one', () => {
  const question = 'Suppose AI moves organizers to remote shifts before a vote. Does the timing justify an injunction under Starbucks?';
  const text = 'I would argue that timing alone falls short under Starbucks Corp. v. McKinney. The board would need to explain why remote shifts would likely cause harm a later order could not repair.';
  const result = parseJusticeResponse(input.justiceId, wrap({ ...argument, text }), question);
  assert.equal(result.mode, 'analogy');
  assert.equal(result.text, text.replace('Starbucks Corp. v. McKinney', 'Starbucks'));
  assert.equal(result.source.quote, JUSTICE_SOURCES[input.justiceId].passages.factors.quote);
  const wrong = text.replace('Starbucks Corp. v. McKinney', 'Imaginary v. Case');
  assert.equal(parseJusticeResponse(input.justiceId, wrap({ ...argument, text: wrong }), question).mode, 'unsupported');
  assert.equal(parse({ ...argument, text: text + 'x'.repeat(900) }).mode, 'unsupported');
});

test('answers take quote, pin and credit from the correct writing and reject fabricated or incomplete output', () => {
  assert.deepEqual(parse(argument).source, justiceCitation('scj-106', 'factors'));
  const record = parse({ mode: 'record', text: 'Thomas would recognize an injury to a private right.', passageId: 'transunion' });
  assert.equal(record.source.credit, 'Dissent');
  assert.equal(record.mode, 'record');
  const reply = wrap({ mode: 'record', text: 'The Court applied the ordinary four factors.', passageId: 'factors' });
  assert.equal(parseJusticeResponse('scj-106', reply, 'Who wrote No. 23-367?').mode, 'record');
  assert.equal(parseJusticeResponse('scj-106', reply, 'Who wrote Docket No. 23-3?').mode, 'unsupported');
  const clarify = { mode: 'clarify', text: 'Which agreement did the parties sign last?', passageId: '' };
  assert.deepEqual(parse(clarify), { mode: clarify.mode, text: clarify.text });
  for (const override of [{ passageId: 'algorithm' }, { passageId: '__proto__' }, { text: 'I held that the board won.' },
    { text: 'I would argue that “invented text”' }, { text: 'I would argue that <a href=x>click</a>' },
    { text: "I would argue that 'the board wins'" }, { text: 'I would argue that, as I said, I decide.' },
    { text: 'I would argue that https://example.org' }, { text: 'I would argue that I would vote against it.' },
    { mode: 'record', text: 'My opinion says otherwise.' }, { mode: 'unsupported' }, { mode: 'invalid' }]) {
    const result = parse({ ...argument, ...override });
    assert.equal(result.mode, 'unsupported');
    assert(!result.source);
  }
  assert.equal(parse({ ...argument, quote: 'invented' }), null);
  assert.equal(parseJusticeResponse(input.justiceId, { ...wrap(argument), stop_reason: 'max_tokens' }), null);
  assert.equal(parseJusticeResponse(input.justiceId, { stop_reason: 'refusal' }).mode, 'unsupported');
});

test('no call outside court, without a key, during a hearing or when the firm refuses the reservation', async () => {
  const world = { epoch: 1000, age: 0, firstDay: 1 }, conn = { joined: true, zone: 'courtroom' };
  assert(canVisitJustice(conn, world, world.epoch));
  for (const changed of [{ joined: false }, { ended: true }, { hearing: {} }, { zone: 'great_hall' }])
    assert(!canVisitJustice({ ...conn, ...changed }, world, world.epoch));
  for (const minutes of [170, 180, 239]) assert(!canVisitJustice(conn, world, world.epoch + minutes * MINUTE_MS));
  assert(canVisitJustice(conn, world, world.epoch + 240 * MINUTE_MS));
  const call = (settings, atCourt, room = {}) => handleJustice(settings, 'test@example.org', input, { atCourt: async () => atCourt }, room, () => assert.fail());
  assert.equal((await call({}, true)).status, 503);
  assert.equal((await call(env, false)).status, 409);
  for (const code of ['duplicate', 'quota', 'closed', 'busy']) {
    const result = await call(env, true, { reserveJustice: async () => ({ ok: false, code }) });
    assert.deepEqual(result.body, { ok: false, code });
  }
});

test('dispatch releases on every outcome and keeps raw provider errors out of logs and responses', async t => {
  const logs = [];
  t.mock.method(console, 'warn', (...args) => logs.push(args));
  const email = 'test@example.org';
  const calls = [];
  const room = {
    async reserveJustice(...args) { calls.push(args); return { ok: true, remaining: 9 }; },
    async finishJustice(...args) { calls.push(args); },
  };
  const call = (provider, settings = env) => handleJustice(settings, email, input, { atCourt: async () => true }, room, provider);
  const live = await call(async () => wrap(argument));
  assert.equal(live.status, 200);
  assert.equal(live.body.requestId, input.requestId);
  assert.equal(live.body.justiceId, input.justiceId);
  assert.equal(live.body.source.short, 'Starbucks');
  assert.equal(live.body.remaining, 9);
  assert.equal(live.body.stub, false);
  const stub = await call(() => assert.fail(), { JUSTICES_STUB: '1', DEV_IDENTITY_EMAIL: email });
  assert.equal(stub.body.stub, true);
  assert.equal((await call(() => null)).status, 502);
  assert.equal((await call(() => ({ stop_reason: 'max_tokens' }))).status, 502);
  const failed = await call(() => { throw Object.assign(new Error(input.question + env.JUSTICES_API_KEY), { status: 401 }); });
  assert.deepEqual(failed, { status: 502, body: { ok: false, code: 'provider_error' } });
  assert.equal((await call(() => { throw Object.assign(new Error(), { name: 'APIConnectionTimeoutError' }); })).status, 504);
  assert.deepEqual(calls, Array(12).fill([email, input.requestId]));
  assert.deepEqual(logs, ['invalid_response', 'output_limit', 'http_401', 'timeout'].map(code => ['justice-service', code]));
});

test('SQLite caps both player and firm across seats, expires stuck calls and rejects midnight replays', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const sql = { exec(query, ...args) { const rows = db.prepare(query).all(...args); return { toArray: () => rows }; } };
  installJusticeQuota(sql);
  const limits = { JUSTICES_DAILY_PER_PLAYER: '2', JUSTICES_DAILY_TOTAL: '3', JUSTICES_MAX_IN_FLIGHT: '2' };
  const ask = (owner, token, time) => reserveJusticeQuota(sql, owner, token, time, limits);
  const day = 86400000;
  assert.deepEqual(ask('a', '1', 10), { ok: true, remaining: 1 });
  assert.equal(ask('a', '1', 15).code, 'duplicate');
  assert.equal(ask('a', '2', 20).code, 'busy');
  assert(ask('b', '3', 25).ok);
  assert.equal(ask('c', '4', 30).code, 'busy');
  assert(ask('a', '2', 31000).ok);
  assert.equal(ask('a', '5', 62000).code, 'quota');
  assert.equal(ask('c', '4', 62000).code, 'quota');
  assert(ask('a', '5', 2 * day - 1).ok);
  assert.equal(ask('a', '5', 2 * day).code, 'duplicate');
  assert.equal(ask('a', '6', 2 * day).code, 'busy');
  assert(ask('a', '6', 2 * day + 30000).ok);
  assert.equal(sql.exec('SELECT min(day) AS oldest FROM justice_asks').toArray()[0].oldest, 1);
});
