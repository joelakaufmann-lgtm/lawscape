import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState } from '../js/state.js';
import { ALL_MAIL_SCENARIOS } from '../js/data/mail.js';
import { STUDY_CASES } from '../js/data/study-cases.js';
import { buildNotebook, indexNotes, noteGrowth, searchNotes, relatedNotes, notebookMarkdown } from '../js/notes.js';
import { topicLayout } from '../js/ui/note-map.js';

const q = id => ALL_MAIL_SCENARIOS.find(s => s.id === id);
const attempts = (firstAt, at = firstAt) => ({firstAt, at, attempts: firstAt === at ? 1 : 2, misses: firstAt === at ? 0 : 1});

test('growth follows discovery while the index prioritizes a corrected question', () => {
  const first = q('mpre_unrepresented_parent'), second = q('mpre_extra_19_changing_sides_on_the_same_contract');
  const player = freshState();
  assert.deepEqual(buildNotebook(player), {notes:[], pages:[], edges:[]});
  player.noteIds = [second.id, first.id];
  player.noteProgress = { [first.id]: attempts(10,30), [second.id]: attempts(20) };
  const {notes, pages, edges} = buildNotebook(player);
  assert.equal(notes[0].s, first);
  assert.equal(notes[0].status, 'Corrected');
  assert.equal(pages.find(p => p.id === 'conflicts').notes.length, 2);
  assert.equal(edges.length, 2);
  const {order, minimum} = noteGrowth(notes);
  assert.deepEqual(order, [notes[0], notes[1]]);
  const initial = indexNotes(order.slice(0, minimum));
  assert.equal(initial.pages.length, 2);
  assert.equal(initial.edges.length, 1);
  assert.deepEqual(initial.edges[0].shared, [notes[0]]);
  assert.deepEqual(relatedNotes(initial.notes, notes[0]), []);
  assert.equal(relatedNotes(notes, notes[0])[0].note, notes[1]);
  player.noteProgress = {};
  assert.equal(noteGrowth(buildNotebook(player).notes).minimum, 2);
});

test('matching local rules outrank a related topic in a different jurisdiction', () => {
  const player = freshState();
  player.noteIds = ['ca_10_berkeley_advance_fee', 'ca_11_long_beach_disputed_fee', 'ny_email_1_the_brownstone_down_payment'];
  const {notes} = buildNotebook(player);
  assert.deepEqual(relatedNotes(notes, notes[2]).map(m => m.reason), ['CRPC 1.15', 'Funds & files']);
  assert.equal(searchNotes(notes, '  calIFORNIA ').length, 2);
  assert.equal(searchNotes(notes, 'CRPC 1.15').length, 2);
  assert.equal(searchNotes(notes, 'Funds & files').length, 3);
  assert.ok(searchNotes(notes, notes[0].rules[0].rule.text.slice(0, 100)).includes(notes[0]));
  assert.equal(searchNotes(notes, 'unknown query').length, 0);
});

test('free practice adds a temporary note and never replaces the scored outcome', () => {
  const player = freshState();
  const scored = q('ca_17_san_luis_obispo_wrong_attachment');
  const practice = STUDY_CASES.find(s => s.id === 'hi_attachment');
  player.noteIds = [scored.id];
  player.noteProgress[scored.id] = attempts(10);
  const original = structuredClone(player);
  const session = new Map([scored, practice].map((s,i) =>
    [s.id, {s, ...attempts(20+i), open:true, misses:1, reviewed:!i}]));
  const book = buildNotebook(player,session);
  assert.equal(book.notes.length, 2);
  assert.equal(book.notes[0].temporary, true);
  assert.equal(book.notes[1].status, 'Correct');
  assert.equal(book.notes[1].preview.reviewed, true);
  assert.equal(searchNotes(book.notes, '', true).length, 2);
  assert.equal(searchNotes(book.notes, 'Hawaii')[0].s, practice);
  assert.equal(buildNotebook(player).notes.length, 1);
  assert.equal(searchNotes(buildNotebook(player).notes, '', true).length, 0);
  assert.deepEqual(original, player);
});

test('the downloadable notebook links actual questions and excludes unrelated character content', () => {
  const p = freshState();
  const sample = q('mpre_toxic_waste');
  p.noteIds = [sample.id, 'retired', sample.id];
  p.holmesMail = [{q:'private question', a:'private reply'}];
  p.apprenticeship.drafts = {personal:'private draft'};
  const md = notebookMarkdown(buildNotebook(p));
  assert.equal(md.match(/^## Note \d+$/gm).length, 1);
  assert.equal(md.match(/\]\(#note-1\)/g).length, 2);
  for (const text of [sample.subject, sample.body, sample.rule, sample.explanation, sample.sourceUrl]) assert.ok(md.includes(text));
  assert.doesNotMatch(md, /private|retired|1970/);
});

test('a full notebook is bounded by the question bank and all topics have distinct map positions', () => {
  const player = freshState();
  player.noteIds = ALL_MAIL_SCENARIOS.map(s => s.id);
  const session = new Map(STUDY_CASES.map(s => [s.id, {s, ...attempts(10)}]));
  const {notes, pages, edges} = buildNotebook(player,session);
  assert.equal(notes.length, 346);
  assert.ok(notes.every(n => n.preferred && n.explanation && n.topics.length));
  for (const {a,b,shared} of edges) {
    assert.notEqual(a,b);
    assert.ok(shared.length && shared.every(n => [a,b].every(id => n.topics.some(t => t.id === id))));
  }
  for (let i=1; i<=pages.length; i++) {
    const slots = topicLayout({pages:pages.slice(0,i),edges});
    assert.equal(new Set([...slots.values()].map(p=>p.x+'-'+p.y)).size, i);
    for (const {x,y} of slots.values()) assert.ok(x>0 && x<100 && y>0 && y<100);
  }
});
