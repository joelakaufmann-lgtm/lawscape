// Online-only integration test. The Pages build runs without npm dependencies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUSTICE_SOURCES } from '../js/data/justice-sources.js';
import { handleJustice, handleFirmJustice } from '../server/justice.mjs';
import { generateJustice } from '../server/justice-provider.mjs';

const input = { justiceId: 'scj-106', question: 'Suppose the AI has only one report?', requestId: 'request_123456789' };
const env = { JUSTICES_API_KEY: 'model-test-only' };
const argument = { mode: 'analogy', passageId: 'factors', text: 'I would argue that one alert alone does not establish the likelihood of irreparable harm.' };
const wrap = data => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({references:[], research:'', ...data}) }] });

test('a fetch timeout from the installed SDK returns 504 without retrying and releases the slot', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new DOMException('Request timed out', 'AbortError');
  });
  const warn = t.mock.method(console, 'warn', () => {});
  const finishJustice = t.mock.fn(async () => {});
  const result = await handleJustice(env, 'visitor@example.org', input, { atCourt: async () => 'courtroom' }, {
    reserveJustice: async () => ({ ok: true, remaining: 1 }), finishJustice,
  }, generateJustice);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(finishJustice.mock.callCount(), 1);
  assert.deepEqual(result, { status: 504, body: { ok: false, code: 'timeout' } });
  assert.deepEqual(warn.mock.calls[0].arguments, ['justice-service', 'timeout']);
});

test('the installed Anthropic SDK can send and parse a structured reply without a network call', async t => {
  const email = 'visitor@example.org';
  let sent, released = false;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const request = new Request(url, init);
    sent = { path: new URL(request.url).pathname, method: request.method,
      usedSecret: request.headers.get('authorization') === 'Bearer ' + env.JUSTICES_API_KEY, body: await request.json() };
    const reply = wrap(argument);
    reply.content.unshift({ type: 'thinking', thinking: '', signature: 'test' });
    return Response.json({ type: 'message', role: 'assistant', model: 'claude-opus-5-5', ...reply });
  });
  const result = await handleJustice(env, email, input, { atCourt: async () => 'courtroom' }, {
    reserveJustice: async () => ({ ok: true, remaining: 1 }),
    finishJustice: async () => { released = true; },
  }, generateJustice);
  assert.equal(result.status, 200);
  assert.equal(sent.method, 'POST');
  assert.equal(sent.path, '/v1/messages');
  assert(sent.usedSecret && released);
  assert.equal(sent.body.model, 'claude-opus-5-5');
  assert(!Object.hasOwn(sent.body, 'thinking'));
  assert.equal(sent.body.output_config.effort, 'low');
  assert.equal(sent.body.max_tokens, 1800);
  assert.equal(sent.body.output_config.format.type, 'json_schema');
  assert.equal(sent.body.messages.length, 1);
  assert(!JSON.stringify(sent.body).includes(email));
  assert(!JSON.stringify(sent.body).includes(input.requestId));
  assert.equal(result.body.text, argument.text);
  assert.equal(result.body.model, 'claude-opus-5-5');
  assert.equal(result.body.source.quote, JUSTICE_SOURCES[input.justiceId].passages.factors.quote);
});

test('a Great Hall turn sends the selected skill to Opus and keeps the reading profile with the asker', async t => {
  const profile='The passage questions the chain of inferences. It cannot decide every application.';
  const answer={mode:'record',passageId:'lopez',profile,text:'Which step connected possession to interstate commerce?'};
  let sent, published;
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    sent=await new Request(url,init).json();
    return Response.json({type:'message', role:'assistant',model:'claude-opus-5-5',...wrap(answer)});
  });
  const result=await handleFirmJustice({...env,JUSTICES_MODEL:'other'},'visitor@example.org',
    {...input,justiceId:'scj-100',share:'firm'}, {atCourt:async ()=>'great_hall'},{
      reserveJustice:async()=>({ok:true,remaining:1}),
      finishJustice:async()=>{},
      publishJustice:async (_,exchange)=>{published=exchange;},
    },generateJustice);
  assert.equal(result.status,200);
  assert.equal(sent.model,'claude-opus-5-5');
  assert.match(sent.system,/ask-justice-william-rehnquist/);
  assert.ok(sent.output_config.format.schema.required.includes('profile'));
  assert.equal(result.body.profile,profile);
  assert.equal(result.body.model,sent.model);
  assert.equal(published.source.author,'Chief Justice Rehnquist');
  assert.equal(published.text,answer.text);
  assert.equal(Object.hasOwn(published,'profile'),false);
});
