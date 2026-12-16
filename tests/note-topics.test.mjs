import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_MAIL_SCENARIOS } from '../js/data/mail.js';
import { STUDY_CASES } from '../js/data/study-cases.js';
import { NOTE_TOPICS, noteTopicIds } from '../js/data/note-topics.js';

const questions = [...ALL_MAIL_SCENARIOS, ...STUDY_CASES];

test('every BarMail and study question has a main topic and at most two distinct links', () => {
  const ids = new Set(NOTE_TOPICS.map(topic => topic.id));
  assert.equal(ids.size, NOTE_TOPICS.length);
  assert.equal(new Set(NOTE_TOPICS.map(topic => topic.title)).size, ids.size);
  assert.equal(new Set(NOTE_TOPICS.map(topic => topic.prompt)).size, ids.size);
  for (const { title, prompt } of NOTE_TOPICS) {
    assert.ok(title.trim());
    assert.match(prompt, /\?$/);
  }
  const used = new Set();
  for (const question of questions) {
    const tags = noteTopicIds(question);
    assert.ok(tags.length >= 1 && tags.length <= 3, question.id);
    assert.equal(new Set(tags).size, tags.length, question.id);
    for (const id of tags) used.add(id);
  }
  assert.deepEqual(used, ids);
});

test('the opening cases make connections that recur across packs', () => {
  const topics = id => noteTopicIds(questions.find(q => q.id === id));
  assert.deepEqual(topics('mpre_unrepresented_parent'), ['contact', 'conflicts']);
  assert.deepEqual(topics('ne_wrong_side'), topics('mpre_unrepresented_parent'));
  assert.deepEqual(topics('ca_09_santa_rosa_former_client'), topics('mpre_extra_19_changing_sides_on_the_same_contract'));
  assert.deepEqual(topics('mpre_toxic_waste'), ['confidentiality', 'reporting']);
  assert.deepEqual(topics('wa_hazard'), topics('mpre_toxic_waste'));
  for (const state of ['id', 'hi', 'me', 'ne']) {
    assert.deepEqual(topics(state + '_attachment'), ['contact', 'confidentiality']);
  }
});

test('topic links follow the saved case ID and ignore unrelated wording', () => {
  assert.deepEqual(noteTopicIds({ id: 'ai_brief' }), ['courts', 'practice', 'integrity']);
  assert.deepEqual(noteTopicIds({ id: 'retired', subject: 'Conflicts', rule: 'Model Rule 1.6' }), []);
  assert.deepEqual(noteTopicIds({ id: 'constructor' }), []);
});
