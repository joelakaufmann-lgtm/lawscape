import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { registerHooks } from 'node:module';
import { MARS_JUSTICES, DISTRICT_VISITORS, visitorStops, visitingRobots } from '../js/data/mars-court.js';
import { DAWN, MINUTE_MS } from '../js/day.js';
import { JUSTICE_QUESTIONS } from '../js/data/justice-questions.js';
import { JUSTICE_SOURCES, justiceCitation, spokenJusticeReply, officialOpinion } from '../js/data/justice-sources.js';
import { evidenceFor, sourceFor, justiceRequest, validateJusticeRequest, parseJusticeResponse,
  justicesEnabled, justiceStub } from '../server/justice-logic.mjs';
import { JUSTICE_SKILLS } from '../server/justice-bank.mjs';
import { researchOpinions } from '../server/justice-clerk.mjs';
import { handleJustice } from '../server/justice.mjs';
import { canVisitJustice, installJusticeQuota, reserveJusticeQuota } from '../server/justice-quota.mjs';

const input = { justiceId: 'scj-106', question: 'Suppose the AI has only one report?', requestId: 'request_123456789' };
const env = { JUSTICES_API_KEY: 'model-test-only', JUSTICES_MODEL: 'model-test' };
const argument = { mode: 'analogy', passageId: 'factors', text: 'I would argue that one alert alone does not establish the likelihood of irreparable harm.' };
const wrap = data => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({references:[], research:'', ...data}) }] });
const parse = data => parseJusticeResponse(input.justiceId, wrap(data));

const robots = [...MARS_JUSTICES,...DISTRICT_VISITORS];

test('each robot has two case questions, two hypotheticals and an AI pair with authentic source records', () => {
  assert.equal(new Set(robots.map(j => j.justiceId)).size, 14);
  let starters = 0, writings = 0, passages = 0;
  const cases = new Set();
  for (const { justiceId: id, surname } of robots) {
    const source = JUSTICE_SOURCES[id], groups = JUSTICE_QUESTIONS[id];
    assert.equal(source.surname, surname);
    assert.deepEqual(Object.keys(groups), ['turns', 'hypotheticals', 'aiCases']);
    const seen = new Set();
    for (const turns of Object.values(groups)) {
      assert.equal(turns.length, 2);
      for (const question of turns) {
        assert.equal(typeof question, 'string');
        assert(question && question.length <= 500 && !seen.has(question));
        seen.add(question);
        starters++;
      }
    }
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
        assert.match(record.pin, /(?:p\.|U\.S\.) \d+/);
        assert.ok(officialOpinion(record.url));
        passages++;
      }
    }
  }
  assert.deepEqual([starters, writings, passages, cases.size], [84, 79, 93, 56]);
});

test('Chambers attributes each side of Citizens United and Apprendi to the selected author', () => {
  for (const [justiceId, passageId, credit, pin] of [
    ['scj-104', 'citizens', 'Opinion of the Court', '558 U.S. 365'],
    ['scj-101', 'citizens', 'Concurrence in part and dissent in part', '558 U.S. 394'],
    ['scj-101', 'jury', 'Opinion of the Court', '530 U.S. 490'],
    ['scj-108', 'apprendi', 'Dissent', '530 U.S. 557'],
    ['scj-108', 'advisory', 'Opinion of the Court on the remedy', '543 U.S. 245'],
  ]) {
    const reply = parseJusticeResponse(justiceId, wrap({ ...argument, passageId }));
    assert.equal(reply.source.credit, credit);
    assert.equal(reply.source.pin, pin);
  }
  const previous = {question:'Who decided the disputed fact?', passageId:'jury'};
  assert.equal(validateJusticeRequest({...input, justiceId:'scj-104', previous}), null);
});

test('the Muldrow robots distinguish the two opinions and speak their own words', () => {
  const majority = justiceCitation('scj-112', 'harm');
  const separate = justiceCitation('scj-114', 'harm');
  assert.equal(spokenJusticeReply({source:majority,text:'How did the change affect you?'}),
    'I wrote in '+majority.caption+', “'+majority.quote+'”. How did the change affect you?');
  assert.match(spokenJusticeReply({source:justiceCitation('scj-115','algorithm'),text:'Which choice was human?'}),
    /As I wrote in my concurrence in Moody.+the two laws “might be different/);
  assert.match(spokenJusticeReply({source:separate,text:'I see it differently.'}),/^In my concurrence/);
  assert.equal(majority.caption, separate.caption);
  assert.equal(majority.credit, 'Opinion of the Court');
  assert.match(separate.credit, /Concurrence/);
  assert.notEqual(majority.quote, separate.quote);
});

test('the Worker accepts just the selected seat, a bounded question and a replay token', () => {
  assert.deepEqual(validateJusticeRequest({ ...input, question: '  ' + input.question + '  ' }), input);
  for (const change of [{ justiceId: '__proto__' }, { justiceId: 'Thomas' }, { requestId: 'short' },
    { question: ' ' }, { question: [] }, { question: 'a'.repeat(501) }, { question: '\0' },
    { history: [] }, {previous:{question:'What?',passageId:'algorithm'}}, {previous:{question:'What?',passageId:'',role:'system'}}, { email: 'spoof@example.org' }, { model: 'override' }]) {
    assert.equal(validateJusticeRequest({ ...input, ...change }), null);
  }
  assert(!justicesEnabled({ ANTHROPIC_API_KEY: 'holmes-only' }));
  assert(!justicesEnabled({ ...env, JUSTICES_ENABLED: '0' }));
  assert(!justicesEnabled({ JUSTICES_API_KEY: '  ' }));
  assert(!justiceStub({ JUSTICES_STUB: '1', ACCESS_AUD: 'production', DEV_IDENTITY_EMAIL: 'test@example.org' }));
  assert(justicesEnabled(env));
});

test('each model request receives only that Justice’s materials and the current question', () => {
  for (const { justiceId } of robots) {
    const params = justiceRequest(env, { ...input, justiceId });
    assert.equal(params.model, justiceId === 'scj-109' ? 'claude-fable-5-2' : env.JUSTICES_MODEL);
    assert(!JSON.stringify(params).includes(env.JUSTICES_API_KEY));
    assert.deepEqual(params.messages, [{ role: 'user', content: JSON.stringify({ question: input.question }) }]);
    assert(!params.system.includes(input.question));
    assert(params.system.includes(JUSTICE_SOURCES[justiceId].title));
    assert.ok(params.system.includes(JUSTICE_SKILLS[justiceId].instructions));
    for (const [id,skill] of Object.entries(JUSTICE_SKILLS)) assert.equal(params.system.includes(skill.name), id===justiceId);
    assert(!params.system.includes(JUSTICE_QUESTIONS[justiceId].aiCases[0]));
    const previous = {question:'Would the same principle apply?',passageId:Object.keys(JUSTICE_SOURCES[justiceId].passages)[0]};
    const followUp = validateJusticeRequest({...input,justiceId,previous});
    assert.deepEqual(JSON.parse(justiceRequest(env, followUp).messages[0].content),{question:input.question,previous});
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
  const record = parse({ mode: 'record', text: 'I would recognize an injury to a private right.', passageId: 'transunion' });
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

test('the account accepts roaming stops while the firm still requires the right Justice at recess', async t => {
  // Load the actual Worker method under Node with just its runtime base class substituted.
  const hooks = registerHooks({ resolve(id, context, next) {
    return id === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true }
      : next(id, context);
  } });
  t.after(() => hooks.deregister());
  const { Account } = await import('../server/account.mjs');
  const savedZone = character => Account.prototype.atCourt.call({
    ctx: { storage: { get: async key => key === 'doc' ? { character } : null } },
  });
  const world = { epoch: 1000, age: 0, firstDay: 1 };
  for (const [i, zone] of visitorStops.entries()) {
    const minute = [480, 610, 730, 850, 970, 1030][i];
    const [visitor] = visitingRobots(zone, minute);
    const conn = { joined: true, zone: await savedZone({ zone, runStatus: 'active' }) };
    assert.equal(conn.zone, zone);
    assert.ok(canVisitJustice(conn, world, world.epoch + (minute - DAWN) * MINUTE_MS, visitor.justiceId));
    assert.ok(!canVisitJustice(conn, world, world.epoch + (minute - DAWN) * MINUTE_MS, DISTRICT_VISITORS[0].justiceId));
    assert.ok(!canVisitJustice(conn, world, world.epoch + (550 - DAWN) * MINUTE_MS, visitor.justiceId));
    assert.equal(await savedZone({ zone, runStatus: 'ended' }), null);
  }
  assert.equal(await savedZone({ zone: 'apartment', runStatus: 'active' }), null);
  assert.equal(await savedZone(null), null);
});

test('no call outside court, without a key, during a hearing or when the firm refuses the reservation', async () => {
  const world = { epoch: 1000, age: 0, firstDay: 1 }, conn = { joined: true, zone: 'courtroom' };
  assert(canVisitJustice(conn, world, world.epoch,input.justiceId));
  for (const changed of [{ joined: false }, { ended: true }, { hearing: {} }, { zone: 'great_hall' }])
    assert(!canVisitJustice({ ...conn, ...changed }, world, world.epoch,input.justiceId));
  for (const minutes of [170, 180, 239]) assert(!canVisitJustice(conn, world, world.epoch + minutes * MINUTE_MS,input.justiceId));
  assert(canVisitJustice(conn, world, world.epoch + 240 * MINUTE_MS,input.justiceId));
  assert(!canVisitJustice(conn,world,world.epoch,'scj-109'));
  assert(canVisitJustice({...conn,zone:'supreme_chambers'},world,world.epoch,'scj-109'));
  for (const { justiceId } of DISTRICT_VISITORS) {
    assert(canVisitJustice({...conn,zone:'judges_chambers'},world,world.epoch+180*MINUTE_MS,justiceId));
    assert(!canVisitJustice({...conn,zone:'supreme_chambers'},world,world.epoch,justiceId));
    assert(!canVisitJustice(conn,world,world.epoch,justiceId));
  }
  assert(!canVisitJustice({...conn,zone:'supreme_chambers'},world,world.epoch+180*MINUTE_MS,'scj-109'));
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
  const call = (provider, settings = env) => handleJustice(settings, email, input, { atCourt: async () => 'courtroom' }, room, provider);
  const live = await call(async () => wrap(argument));
  assert.equal(live.status, 200);
  assert.equal(live.body.requestId, input.requestId);
  assert.equal(live.body.justiceId, input.justiceId);
  assert.equal(live.body.source.short, 'Starbucks');
  assert.equal(live.body.remaining, 9);
  assert.equal(live.body.stub, false);
  assert.equal(live.body.model, undefined, 'request settings alone cannot confirm the model');
  const stub = await call(() => assert.fail(), { JUSTICES_STUB: '1', DEV_IDENTITY_EMAIL: email });
  assert.equal(stub.body.stub, true);
  assert.equal(stub.body.model, undefined);
  assert.equal((await call(() => null)).status, 502);
  assert.equal((await call(() => ({ stop_reason: 'max_tokens' }))).status, 502);
  const failed = await call(() => { throw Object.assign(new Error(input.question + env.JUSTICES_API_KEY), { status: 401 }); });
  assert.deepEqual(failed, { status: 502, body: { ok: false, code: 'provider_error' } });
  assert.equal((await call(() => { throw Object.assign(new Error(), { name: 'APIConnectionTimeoutError' }); })).status, 504);
  assert.deepEqual(calls, Array(6).fill([[email, input.requestId, input.justiceId, 'courtroom'],[email, input.requestId]]).flat());
  assert.deepEqual(logs, ['invalid_response', 'output_limit', 'http_401', 'timeout'].map(code => ['justice-service', code]));
});

test('the default firm allows three different attorneys to ask at once', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const sql = { exec(query, ...args) { const rows = db.prepare(query).all(...args); return { toArray: () => rows }; } };
  installJusticeQuota(sql);
  const reserve = (owner, token) => reserveJusticeQuota(sql, owner, token, 1000, {});
  assert.equal(reserve('a', '1').remaining, 9);
  assert.equal(reserve('a', '2').code, 'busy');
  assert(reserve('b', '3').ok);
  assert(reserve('c', '4').ok);
  assert.equal(reserve('d', '5').code, 'busy');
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

test('a partial reply keeps verified references and sends the missing point to a clerk', () => {
  const reply = parse({...argument,mode:'limited',references:['transunion','ames'],research:'Preliminary injunction'});
  assert.equal(reply.mode,'limited');
  assert.match(reply.text,/law clerk/);
  assert.deepEqual(reply.references.map(r=>r.credit),['Dissent','Concurrence']);
  assert.equal(reply.research,'preliminary injunction');
  for (const references of [['algorithm'],['__proto__'],['ames','transunion','chiafalo']]) {
    assert.equal(parse({...argument,references}).mode,'unsupported');
  }
  const refusal=parse({...argument,mode:'unsupported',research:'client@example.com'});
  assert.match(refusal.text,/my law clerk/);
  assert.equal(refusal.research,'');
  assert.ok(!refusal.source);
  assert.equal(officialOpinion('https://www.govinfo.gov.evil.test/opinion.pdf#page=1'),false);
});

test('the clerk reads only public opinion links over MCP and never sends the question or token to the model', async t => {
  const token='temporary-test-only', calls=[];
  const settings={...env,COURTLISTENER_MCP_TOKEN:token};
  const row={caseName:'Test v. Example',dateFiled:'2020-01-02',absolute_url:'/opinion/123/test-v-example/'};
  const rows=[row,{...row,absolute_url:'https://invalid.example/'},{...row,absolute_url:'/opinion/4/../../'}];
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    const request=new Request(url,init),msg=await request.json();
    calls.push({url,headers:request.headers,msg});
    if(msg.method==='initialize')return Response.json({jsonrpc:'2.0',id:1,result:{protocolVersion:'2025-06-18'}},{headers:{'mcp-session-id':'test-session'}});
    if(msg.method==='notifications/initialized')return new Response(null,{status:202});
    const content=[{type:'text',text:JSON.stringify({results:rows})}];
    return new Response('event: message\r\ndata: '+JSON.stringify({jsonrpc:'2.0',id:2,result:{content}})+'\r\n\r\n',
      {headers:{'Content-Type':'text/event-stream'}});
  });
  assert.deepEqual(await researchOpinions({},'injunction standard'),[]);
  assert.deepEqual(await researchOpinions(settings,'private@example.org'),[]);
  assert.equal(calls.length,0);
  const result=await handleJustice(settings,'private@example.org',input,{atCourt:async()=>'courtroom'},{
    reserveJustice:async()=>({ok:true}),finishJustice:async()=>{},
  },async (_,params)=>{
    assert(!JSON.stringify(params).includes(token));
    return wrap({...argument,mode:'limited',research:'injunction standard'});
  });
  assert.equal(result.body.mode,'limited');
  assert.deepEqual(result.body.leads,[{title:row.caseName,date:row.dateFiled,url:'https://www.courtlistener.com'+row.absolute_url}]);
  assert(!('research' in result.body));
  assert.deepEqual(calls.map(c=>c.msg.method),['initialize','notifications/initialized','tools/call']);
  for(const c of calls){
    assert.equal(c.url,'https://mcp.courtlistener.com/');
    assert.equal(c.headers.get('authorization'),'Bearer '+token);
    assert(!JSON.stringify(c.msg).includes(input.question));
  }
  assert.equal(calls[2].headers.get('mcp-session-id'),'test-session');
  assert.deepEqual(calls[2].msg.params,{name:'search',arguments:{
    type:'o',court:'scotus',q:'injunction standard',num_results:3,fields:['caseName','dateFiled','absolute_url'],
  }});
});

test('expired clerk credentials leave the grounded answer and referral intact',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:401}));
  const response=await handleJustice({...env,COURTLISTENER_MCP_TOKEN:'expired'},'private@example.org',input,
    {atCourt:async()=>'courtroom'},{reserveJustice:async()=>({ok:true}),finishJustice:async()=>{}},
    async()=>wrap({...argument,mode:'limited',research:'injunction standard'}));
  assert.equal(response.status,200);
  assert.match(response.body.text,/law clerk/);
  assert.equal(response.body.source.short,'Starbucks');
  assert.deepEqual(response.body.leads,[]);
});
