// Online-only integration test. The Pages build runs without npm dependencies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUSTICE_SOURCES } from '../js/data/justice-sources.js';
import { handleJustice } from '../server/justice.mjs';
import { generateJustice } from '../server/justice-provider.mjs';

const input = { justiceId: 'scj-106', question: 'Suppose the AI has only one report?', requestId: 'request_123456789' };
const env = { JUSTICES_API_KEY: 'model-test-only' };
const argument = { mode: 'analogy', passageId: 'factors', text: 'I would argue that one alert alone does not establish the likelihood of irreparable harm.' };
const wrap = data => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({references:[], research:'', ...data}) }] });

test('the installed Anthropic SDK can send and parse a structured reply without a network call', async t => {
  const email = 'visitor@example.org';
  let sent, released = false;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const request = new Request(url, init);
    sent = { path: new URL(request.url).pathname, method: request.method,
      usedSecret: request.headers.get('authorization') === 'Bearer ' + env.JUSTICES_API_KEY, body: await request.json() };
    return Response.json({ type: 'message', role: 'assistant', ...wrap(argument) });
  });
  const result = await handleJustice(env, email, input, { atCourt: async () => 'courtroom' }, {
    reserveJustice: async () => ({ ok: true, remaining: 1 }),
    finishJustice: async () => { released = true; },
  }, generateJustice);
  assert.equal(result.status, 200);
  assert.equal(sent.method, 'POST');
  assert.equal(sent.path, '/v1/messages');
  assert(sent.usedSecret && released);
  assert.equal(sent.body.model, 'claude-haiku-5-5');
  assert.equal(sent.body.thinking.type, 'disabled');
  assert.equal(sent.body.output_config.effort, 'low');
  assert.equal(sent.body.max_tokens, 900);
  assert.equal(sent.body.output_config.format.type, 'json_schema');
  assert.equal(sent.body.messages.length, 1);
  assert(!JSON.stringify(sent.body).includes(email));
  assert(!JSON.stringify(sent.body).includes(input.requestId));
  assert.equal(result.body.text, argument.text);
  assert.equal(result.body.source.quote, JUSTICE_SOURCES[input.justiceId].passages.factors.quote);
});
