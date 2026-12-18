import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RULE_LIBRARY } from '../js/data/rules.js';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
import { STUDY_CASES } from '../js/data/study-cases.js';
import { PRACTICE_PACKS } from '../js/data/practice-packs.js';
import { ALL_MAIL_SCENARIOS, practiceInbox, scenarioMatchesPack } from '../js/data/mail.js';
import { caseRules, searchShelf, shelfForPack } from '../js/data/collections.js';
import { applyAction } from '../js/actions.js';
import { freshState } from '../js/state.js';

const study = PRACTICE_PACKS.filter(p => p.studyOnly && p.studyCount > 3);
const all = [...ALL_MAIL_SCENARIOS, ...STUDY_CASES];
const shelfOf = code => RULE_LIBRARY.find(s => s.code === code);

test('the catalogue separates publisher guides, rule text and inactive headings', () => {
  const { places, guides } = ETHICS_ATLAS;
  assert.deepEqual(['Complete','Partial','Stub'].map(k => places.filter(p => p.status === k).length), [56,0,0]);
  for (const code of ['hi','mp','md','ok','sc','vi','vt']) assert.equal(places.find(p => p.code === code).path, 'ethics-check-' + code + '/references/rpc.md');
  assert.equal(new Set(guides.map(g => g.code)).size, 40);
  assert.equal(new Set(guides.map(g => g.code.split('-')[0])).size, 17);
  assert.equal(guides.flatMap(g => g.roles).length, 56);
  assert.equal(guides.find(g => g.code === 'hkg').roles.length, 2);
  assert.equal(RULE_LIBRARY.length, 15);
  assert.equal(RULE_LIBRARY.flatMap(s => s.rules).length, 1054);
  assert.equal(RULE_LIBRARY.flatMap(s => s.rules).filter(r => r.text).length, 980);
  for (const [code, n] of [['me','1.17'],['me','2.2'],['ne','3-507.5']]) {
    assert.equal(shelfOf(code).rules.find(r => r.number === n).text, '');
  }
});

test('state searches handle nested pinpoints, section prefixes and letter suffixes', () => {
  for (const [code, input, expected] of [
    ['id','1.16A(c)(6)','1.16A'], ['me','Rule 1.17A(b)(1)(B)','1.17A'],
    ['me','7.2-A','7.2-A'], ['ne','§ 3-501.7(c)(5)(i)','3-501.7'],
    ['ne','Neb. Ct. R. § 3-501.7(c)(5)(ii)','3-501.7'], ['hi','HRPC 4.4(b)(3)','4.4'],
  ]) assert.deepEqual(searchShelf(shelfOf(code), input).map(r => r.number), [expected], input);
});

test('the four original study packs retain 15 exercises with verified internal links and paired alternatives', async () => {
  const manifest = JSON.parse(await readFile(new URL('../content/questions/us/packs.json', import.meta.url)));
  const sources = JSON.parse(await readFile(new URL('../content/references/us/sources.json', import.meta.url)));
  assert.deepEqual(study.map(p => p.id), ['hi','id','me','ne']);
  assert.equal(new Set(all.map(s => s.id)).size, 514);
  assert.equal(PRACTICE_PACKS.filter(p => p.sourceType).reduce((n,p) => n + p.count, 0), 514);
  assert.equal(STUDY_CASES.length, 228);
  for (const pack of study) {
    const cases = STUDY_CASES.filter(q => !q.office && q.sourceType === pack.sourceType);
    const shelf = shelfOf(pack.id);
    assert.equal(shelf.id, shelfForPack(pack.id));
    assert.equal(manifest[pack.id].sourceDigest, sources[pack.id].sourceDigest);
    assert.equal(manifest[pack.id].stage, 'study');
    assert.equal(pack.review, 'pending');
    assert.equal(pack.count, 18);
    const levels = list => [1,2,3].map(d => list.filter(q => q.difficulty === d).length);
    assert.deepEqual(levels(cases), [5,7,3]);
    assert.deepEqual(levels(cases.slice(0,5)), [2,2,1]);
    assert.equal(cases.filter(q => q.id === pack.id + '_attachment').length, 1);
    for (const q of cases) {
      assert.ok(q.studyOnly && !q.gold && q.explanation && q.jurisdiction === pack.label);
      assert.equal(q.choices.filter(c => c.grade === 'correct').length, 1);
      assert.equal(q.choices.filter(c => c.grade === 'wrong' && c.why).length, 2);
      assert.deepEqual(caseRules(q).map(ref => ref.rule.number), q.ruleNumbers);
      for (const { number, path } of q.citations) {
        const input = number + path.map(x => '(' + x + ')').join('');
        assert.ok(q.rule.includes(input));
        assert.ok(searchShelf(shelf,input).some(r => r.number === number && r.text && !/aspirational/i.test(r.title)), q.id);
      }
    }
  }
});

test('study replies and hints cannot affect a run even with study items supplied to the scored selector', () => {
  const player = { ...freshState(), gold: 100, ethics: 5, casesDone: 12, mpreIntro: false };
  for (const q of STUDY_CASES) {
    for (const pack of [q.id.split('_')[0], 'mixed']) {
      player.practicePack = pack;
      const before = structuredClone(player);
      assert.equal(scenarioMatchesPack(q, pack), false);
      assert.ok(!practiceInbox(player, all).unread.some(s => s.studyOnly));
      for (const type of ['answer_scenario','buy_hint']) {
        assert.throws(() => applyAction(player, { type, scenarioId: q.id, choiceIndex: 1 }, { now: 1000 }), /not open/);
      }
      assert.deepEqual(player, before);
    }
  }
});

test('all 56 U.S. assignments have three ungraded BarMail emails with sources and review notices', () => {
  const packs = PRACTICE_PACKS.filter(p => p.state);
  assert.equal(packs.length, 56);
  assert.equal(packs.filter(p => !p.studyOnly).length, 8);
  for (const { code, name } of ETHICS_ATLAS.places) {
    const pack = packs.find(p => p.id === code);
    const pool = STUDY_CASES.filter(q => q.sourceType === pack.sourceType);
    const office = pool.filter(q => q.office === code);
    assert.equal(pack.review, 'pending');
    assert.equal(pack.studyCount, pool.length);
    assert.equal(pack.count, all.filter(q => q.sourceType === pack.sourceType).length);
    assert.deepEqual(office.map(q => q.difficulty), [1, 2, 3]);
    for (const q of office) {
      assert.equal(q.jurisdiction, name);
      assert.ok(q.studyOnly && q.gold === 0 && q.explanation && q.rule && q.topics.length);
      assert.equal(q.choices.filter(c => c.grade === 'correct').length, 1);
      assert.equal(new Set(q.choices.map(c => c.text)).size, 3);
      assert.match(q.sourceNote, /Pending independent legal review/);
      assert.equal(new URL(q.sourceUrl).protocol, 'https:');
      assert.ok(q.authorityUrl.includes(ETHICS_ATLAS.sha + '/example-skills/ethics-check-' + code + '/'), q.id);
    }
  }
});
