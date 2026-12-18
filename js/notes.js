// Project the character's answers onto the current edition of the library.
// Topic links group exercises for comparison. Rule links require the same shelf.
import { ALL_MAIL_SCENARIOS } from './data/mail.js';
import { caseRules } from './data/collections.js';
import { practicePack, packIdForSourceType } from './data/practice-packs.js';
import { NOTE_TOPICS, noteTopicIds } from './data/note-topics.js';

const scored = new Map(ALL_MAIL_SCENARIOS.map(s => [s.id, s]));
const topicById = new Map(NOTE_TOPICS.map(t => [t.id, t]));
const fold = text => text.normalize('NFD').replace(/[\u0300-\u036fʻ’']/g, '').toLowerCase().trim();
export const tally = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

function notePage(s, progress, outstanding, temporary, preview) {
  const { at = 0, firstAt = 0, attempts = 0, misses = 0 } = progress || {};
  const area = s.jurisdiction || practicePack(packIdForSourceType(s.sourceType)).label;
  const preferred = s.choices.find(c => c.grade === 'correct');
  const explanation = s.explanation || preferred?.why || '';
  const topics = noteTopicIds(s).map(id => topicById.get(id));
  const rules = caseRules(s);
  const status = outstanding ? (outstanding.reviewed ? 'Reviewed · still open' : 'To review')
    : misses ? 'Corrected' : attempts ? 'Correct' : 'Saved';
  const text = fold([area, s.subject, s.rule, s.body, explanation, preferred?.text,
    ...topics.map(t => t.title), ...rules.map(({shelf,rule}) =>
      [shelf.citation, rule.number, rule.title, rule.text].join(' '))].join(' '));
  return { s, area, explanation, preferred, topics, rules, status, text, temporary,
    outstanding, preview, needsReview: !!(outstanding || preview?.open), firstAt, at, attempts, misses };
}

export function buildNotebook(player, sessionNotes = new Map()) {
  const open = new Map(player.missed.map(entry => [entry.id, entry]));
  const saved = new Set(player.noteIds);
  const notes = [];
  for (const id of [...saved].reverse()) {
    const s = scored.get(id);
    if (s) notes.push(notePage(s, player.noteProgress?.[id], open.get(id), false, sessionNotes.get(id)));
  }
  // California and New York have a free preview of a scored case. An
  // ungraded retry must never supersede the character's scored answer.
  for (const [id, entry] of sessionNotes) {
    if (!saved.has(id)) notes.push(notePage(entry.s, entry, entry.open ? entry : null, true));
  }
  notes.sort((a, b) => b.at - a.at);
  return indexNotes(notes);
}

// Rebuild links for any subset of the notebook without re-reading the
// question bank or adding invisible questions to the topic counts.
export function indexNotes(notes) {
  const pages = NOTE_TOPICS.map(t => ({ ...t, notes: notes.filter(note => note.topics.includes(t)) }))
    .filter(page => page.notes.length);
  const edges = [];
  for (let i = 0; i < pages.length; i++) {
    for (const other of pages.slice(i + 1)) {
      const shared = pages[i].notes.filter(note => other.notes.includes(note));
      if (shared.length) edges.push({ a: pages[i].id, b: other.id, shared });
    }
  }
  return { notes, pages, edges };
}

// Keep undated imports together. The map can replay note discovery, but
// a correction only affects the current review status, never discovery order.
export function noteGrowth(notes) {
  const order = [...notes].reverse().sort((a,b) => a.firstAt - b.firstAt);
  const minimum = Math.max(1, order.filter(note => !note.firstAt).length);
  return { order, minimum };
}

export function searchNotes(notes, query, openOnly = false) {
  const term = fold(query);
  return notes.filter(note => (!openOnly || note.needsReview) && note.text.includes(term));
}

export function relatedNotes(notes, current) {
  const matches = [];
  for (const note of notes) {
    if (note === current) continue;
    const ref = note.rules.find(({shelf, rule}) =>
      current.rules.some(r => r.shelf === shelf && r.rule === rule));
    const sameRule = ref || (note.area === current.area && note.s.rule === current.s.rule);
    const topics = note.topics.filter(t => current.topics.includes(t));
    if (!sameRule && !topics.length) continue;
    const reason = ref ? ref.shelf.citation + ' ' + ref.rule.number : sameRule ? 'Same rule' : topics[0].title;
    matches.push({ note, reason, score: (sameRule ? 10 : 0) + topics.length });
  }
  return matches.sort((a,b) => b.score - a.score);
}

// A portable, internally linked copy. Only game-authored text and the
// corresponding progress are included, never chats, searches or drafts.
export function notebookMarkdown({ notes, pages }) {
  const date = new Intl.DateTimeFormat('en-CA', {year:'numeric', month:'2-digit', day:'2-digit'});
  const out = ['# LawScape · My Notes', '', 'Fictional practice exercises for study. Check the current sources for each jurisdiction.', '',
    '## Topic index', ''];
  const index = new Map(notes.map((note, i) => [note, i + 1]));
  for (const page of pages) {
    out.push('### ' + page.title, '', page.prompt, '');
    for (const note of page.notes) {
      out.push('- [' + note.s.subject + '](#note-' + index.get(note) + ') · ' + note.area);
    }
    out.push('');
  }
  for (const note of notes) {
    const { s, area, temporary, status, at, preferred, explanation, topics, attempts } = note;
    out.push('## Note ' + index.get(note), '', '**' + s.subject + '**', '',
      [area, status, temporary ? 'Ungraded practice' : 'BarMail', attempts && tally(attempts, 'recorded attempt'),
        at && date.format(at)].filter(Boolean).join(' · '), '',
      topics.map(t => t.title).join(' · '), '', s.body, '', '**' + s.rule + '**', '', explanation, '',
      'Preferred reply — ' + preferred.text, '');
    if (s.authorityUrl) out.push(s.authorityUrl, '');
    if (s.sourceNote) out.push(s.sourceNote, '');
    if (s.sourceUrl) out.push('[Cited source](' + s.sourceUrl + ')', '');
    if (note.preview) out.push('Session practice · ' + (note.preview.open ? 'To review' : 'Correct'), '');
    out.push('[Topic index](#topic-index)', '');
  }
  return out.join('\n');
}
