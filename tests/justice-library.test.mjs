import test from 'node:test';
import assert from 'node:assert/strict';
import { CHIEF_JUSTICES } from '../js/data/court.js';
import { CHIEF_SOURCES } from '../js/data/chief-sources.js';
import { chiefQuestions } from '../js/data/chief-lessons.js';
import { COURT_LIBRARY } from '../js/data/justice-library.js';
import { JUSTICE_ERAS, JUSTICE_SCHEDULE } from '../js/data/justice-schedule.js';
import { JUSTICE_SOURCES, justiceCitation, officialOpinion, spokenJusticeReply } from '../js/data/justice-sources.js';
import { practiceReply } from '../js/data/justice-practice.js';
import { justiceZone } from '../js/data/mars-court.js';
import { findJustices } from '../js/ui/justice-library.js';
import { transcript } from '../js/ui/chat-export.js';
import { ZONES } from '../js/world/zones.js';
import { CHIEF_PROFILES } from '../server/chief-profiles.mjs';
import { evidenceFor, justiceRequest, parseJusticeResponse, sourceFor, validateJusticeRequest } from '../server/justice-logic.mjs';

// Order by Chief Justice service. Hughes first joined the Court before Taft.
const hall = [1,2,10,13,24,39,43,50,55,69,62,73,85,88,97,100].map(number => 'scj-' + String(number).padStart(3,'0'));
const request = { requestId:'library_test_1234', justiceId:'scj-100', question:'Which limits did the opinion identify?' };
const reply = (fields = {}, id = request.justiceId) => parseJusticeResponse(id, {
  stop_reason:'end_turn',
  content:[{ type:'text', text:JSON.stringify({
    mode:'record', passageId:'lopez', references:[], research:'',
    text:'The opinion examined the connection to interstate commerce.',
    profile:'The opinion identifies categories of regulation. The application depends on the facts.',
    ...fields,
  }) }],
});

test('the catalogue indexes 116 distinct biographies by service, era, school, case and appointing president', () => {
  const ids = findJustices('');
  assert.equal(ids.length, 116);
  assert.equal(new Set(ids.map(id => COURT_LIBRARY[id].nid)).size, 116);
  for (const id of ids) {
    const bio = COURT_LIBRARY[id], entry = JUSTICE_SCHEDULE[Number(id.slice(4))-1];
    assert.ok(bio.name && bio.born && bio.education.length && bio.service.length && entry.cases.length, id);
    assert.ok(Number.isSafeInteger(bio.nid) && bio.nid > 0);
    assert.ok(findJustices(bio.name).includes(id));
    for (const [office,start,end,president] of bio.service) {
      assert.ok(['associate','chief'].includes(office) && president, id);
      assert.ok(Number.isFinite(Date.parse(start)) && (!end || Date.parse(end) > Date.parse(start)), id);
    }
  }
  const byEra = JUSTICE_ERAS.flatMap((_,i) => findJustices('','era-'+i));
  assert.deepEqual(byEra.sort(), [...ids].sort());
  assert.deepEqual(findJustices('','chief'), [...hall, 'scj-109'].sort());
  assert.deepEqual(findJustices('','sitting'), ['scj-106','scj-109','scj-110','scj-111','scj-112','scj-113','scj-114','scj-115','scj-116']);
  assert.deepEqual(findJustices('Ketanji Harvard'), ['scj-116']);
  assert.deepEqual(findJustices('O’Connor'), ['scj-102']);
  assert.deepEqual(findJustices('Lopez','hall'), ['scj-100']);
  assert.deepEqual(findJustices('Franklin D. Roosevelt','hall'), ['scj-073']);
});

test('all 16 busts have the same identities in the room, directory, historical sources and server', () => {
  assert.deepEqual(CHIEF_JUSTICES.map(j => j.justiceId), hall);
  assert.deepEqual(ZONES.great_hall.props.filter(p => p.type === 'bust').map(p => p.justiceId), hall);
  assert.deepEqual(findJustices('','hall'), hall);
  for (const bank of [CHIEF_PROFILES, CHIEF_SOURCES]) assert.deepEqual(Object.keys(bank).sort(), [...hall].sort());
  for (const id of hall) {
    const guide = CHIEF_SOURCES[id];
    assert.equal(guide.id, id);
    assert.ok(guide.historical && guide.prompt && guide.facts);
    assert.ok(COURT_LIBRARY[id].name.includes(guide.surname));
    assert.deepEqual(JUSTICE_SOURCES[id], guide);
    assert.equal(justiceZone(id, 570), 'great_hall');
    assert.equal(justiceZone(id, 610), 'great_hall');
    assert.ok(validateJusticeRequest({...request,justiceId:id}));
  }
  // A catalogue entry alone does not enable a conversation.
  assert.equal(validateJusticeRequest({...request,justiceId:'scj-003'}), null);
});

test('all 75 candidate passages resolve to the selected author, exact excerpt and official report page', () => {
  let count = 0;
  for (const id of hall) {
    const guide = CHIEF_SOURCES[id], works = CHIEF_PROFILES[id].works;
    assert.equal(guide.count, works.length);
    assert.deepEqual(justiceCitation(id,guide.source), sourceFor(id,guide.source));
    const evidence = evidenceFor(id);
    assert.equal(evidence.length, works.length);
    for (const work of works) {
      const source = sourceFor(id,work.id);
      assert.equal(source.author, guide.title);
      assert.equal(source.caption, work.title);
      assert.equal(source.quote, work.quote);
      assert.equal(source.credit, work.role);
      assert.equal(source.pin, work.pin);
      assert.match(source.pin, /^\d+ U\.S\. \d+/);
      assert.equal(source.url, work.url);
      assert.ok(officialOpinion(source.url), source.url);
      assert.ok(evidence.some(e => e.passages[work.id] === source.quote && e.role === source.credit && e.title === source.caption));
      assert.deepEqual(reply({passageId:work.id},id).source, source);
      count++;
    }
  }
  assert.equal(count, 75);
  const url = sourceFor('scj-013','marbury').url;
  assert.equal(officialOpinion(url.replace('tile.loc.gov','tile.loc.gov.example.com')), false);
  assert.equal(officialOpinion(url.split('#')[0]), false);
});

test('historical questions use Opus 5.5 and only the chosen Chief Justice’s skill and passage IDs', () => {
  const env = {JUSTICES_MODEL:'ordinary-bench-model'};
  for (const justiceId of hall) {
    const skill = CHIEF_PROFILES[justiceId];
    const params = justiceRequest(env, {...request,justiceId});
    assert.equal(params.model, 'claude-opus-5-5');
    assert.ok(params.system.includes(skill.name) && params.system.includes(skill.instructions));
    assert.ok(!params.system.includes(request.question));
    for (const other of hall) if (other !== justiceId) assert.ok(!params.system.includes(CHIEF_PROFILES[other].instructions));
    const schema = params.output_config.format.schema;
    assert.ok(schema.required.includes('profile'));
    assert.equal(schema.additionalProperties, false);
    const ids = skill.works.map(w => w.id);
    assert.deepEqual(schema.properties.passageId.enum, ['', ...ids]);
    assert.deepEqual(schema.properties.references.items.enum, ids);
  }
  assert.equal(justiceRequest(env,{...request,justiceId:'scj-109'}).model, 'claude-fable-5-2');
  assert.equal(justiceRequest(env,{...request,justiceId:'scj-106'}).model, env.JUSTICES_MODEL);
});

test('foreign passages cannot enter through the primary citation, additional references or a follow-up', () => {
  const previous = {question:'What was the issue?', passageId:'marbury'};
  assert.equal(validateJusticeRequest({...request,previous}), null);
  assert.ok(validateJusticeRequest({...request,justiceId:'scj-013',previous}));
  for (const bad of [{passageId:'marbury'}, {references:['morrison','marbury']}, {references:['__proto__']}]) {
    const result = reply(bad);
    assert.equal(result.mode, 'unsupported');
    assert.ok(!result.source && !result.profile);
  }
  const good = reply({references:['morrison','morrison']});
  assert.deepEqual(good.references, [sourceFor('scj-100','morrison')]);
  const saved = transcript('Great Hall', [{...good, name:good.source.author, text:spokenJusticeReply(good)}]);
  for (const part of [good.profile,good.source.quote,good.source.url,good.references[0].url]) assert.ok(saved.includes(part));
});

test('a grounded profile is required and neither historical field can impersonate the author or invent sources', () => {
  assert.equal(reply({profile:undefined}), null);
  assert.equal(reply({profile:''}).mode, 'unsupported');
  for (const field of ['text','profile']) {
    for (const prose of ['I remember the hearing.', 'Counsel asked us for guidance.', 'Our reasoning was clear.',
      'A “manufactured quotation”', 'See https://example.com/', 'See Invented v. Case.']) {
      assert.equal(reply({[field]:prose}).mode, 'unsupported', field+' '+prose);
    }
    for (const prose of ['The opinion considered Article I powers.', 'The question concerns US commerce.']) {
      assert.equal(reply({[field]:prose})[field], prose);
    }
  }
  const question = 'Which activity did Congress regulate?';
  assert.deepEqual(reply({mode:'clarify',profile:'',passageId:'',text:question}), {mode:'clarify',text:question});
});

test('Rutledge has one individual opinion and permits attribution only', () => {
  const id = 'scj-002', fields = {
    passageId:'talbot', text:'The damages order came from the Court.',
    profile:'The individual paragraph discusses proof of intent. One opinion cannot establish a pattern.',
  };
  assert.equal(CHIEF_SOURCES[id].count, 1);
  assert.equal(reply(fields,id).source.credit, 'Individual opinion');
  assert.equal(reply({...fields,mode:'analogy'},id).mode, 'unsupported');
  assert.match(practiceReply(id,1).text, /damages order.*Court/);
  assert.equal(CHIEF_SOURCES['scj-001'].count, 3);
});

test('each bust offers six prompts and three guided replies with third-person narration and a verified passage', () => {
  for (const id of hall) {
    const guide = CHIEF_SOURCES[id], groups = chiefQuestions(guide);
    const prompts = [groups.turns,groups.hypotheticals,groups.aiCases];
    assert.ok(prompts.every(pair => pair.length === 2));
    assert.equal(new Set(prompts.flat()).size, 6);
    for (const question of prompts.flat()) assert.ok(validateJusticeRequest({...request,justiceId:id,question}));
    for (const index of [0,1,2]) {
      const answer = practiceReply(id,index);
      assert.ok(answer.practice && answer.question && answer.text);
      assert.equal(answer.mode, index && id !== 'scj-002' ? 'analogy' : 'record');
      assert.deepEqual(answer.source, justiceCitation(id,guide.source));
      const spoken = spokenJusticeReply(answer);
      assert.ok(spoken.startsWith(guide.title) && spoken.includes(guide.caption) && spoken.includes(answer.source.quote));
      assert.doesNotMatch(spoken, /\bI wrote\b/);
    }
  }
});
