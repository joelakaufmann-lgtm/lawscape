import { buildNotebook, indexNotes, noteGrowth, notebookMarkdown, relatedNotes, searchNotes, tally } from '../notes.js';
import { drawTopicMap, noteIcon } from './note-map.js';

function download(book) {
  const file = new Blob([notebookMarkdown(book)], {type:'text/markdown;charset=utf-8'});
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'lawscape-my-notes.md';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openNotebook(ui, player, sessionNotes, {reports, practice, review, questionId}) {
  const {openPanel, add, button, link} = ui;
  const book = buildNotebook(player, sessionNotes);
  const {notes, pages} = book;
  const body = openPanel('My Notes');
  const panel = body.closest('#panel-inner');
  panel.classList.add('campus-panel');
  const heading = panel.querySelector('#panel-title');
  heading.prepend(noteIcon('book'));
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  body.scrollTop = 0;
  const container = add(body, 'section', null, 'notebook');
  container.addEventListener('keydown', event => {
    if (event.key.startsWith('Arrow')) event.stopPropagation();
  });
  if (!notes.length) {
    const empty = add(container, 'div', null, 'notes-empty');
    add(empty, 'small', 'Law Library  /  Private study');
    add(empty, 'h3', 'Start your notebook');
    add(empty, 'p', 'Each BarMail reply adds a question to your map. Follow a topic to compare the rules you’ve encountered. A correct retry keeps the note and clears it from review.');
    button(empty, 'Try a library case →', practice);
    add(empty, 'p', 'Ungraded notes last for this session. Scored notes stay with this attorney.', 'note-caption');
    button(empty, '← My Library', reports);
    return;
  }

  const count = tally(notes.length, 'question') + ' · ' + tally(pages.length, 'topic');
  add(heading, 'small', count);
  const browser = add(container, 'div', null, 'notes-browser');
  const controls = add(browser, 'nav', null, 'notes-controls');
  const mapTab = button(controls, 'Map', () => { search.value = ''; openOnly = false; show('map'); });
  mapTab.prepend(noteIcon('map'));
  const listTab = button(controls, 'Index', () => show('index'));
  listTab.prepend(noteIcon('list'));
  const {order, minimum} = noteGrowth(notes);
  const growthTab = button(controls, 'Growth', () => { search.value = ''; openOnly = false; show('growth'); });
  growthTab.hidden = minimum === notes.length;
  const field = add(controls, 'label');
  field.append(noteIcon('search'));
  const search = add(field, 'input');
  search.type = 'search';
  search.placeholder = 'Search notes';
  search.setAttribute('aria-label', 'Search rules, topics, questions or jurisdictions');
  search.oninput = () => show('index');

  const graph = add(browser, 'div', null, 'notes-graph');
  graph.setAttribute('role', 'group');
  graph.setAttribute('aria-label', 'Topic map. Lines connect topics in the same question.');
  const timeline = add(browser, 'div', null, 'note-timeline');
  const step = add(timeline, 'output');
  const slider = add(timeline, 'input');
  slider.type = 'range';
  slider.min = minimum;
  slider.max = notes.length;
  slider.value = minimum;
  slider.setAttribute('aria-label', 'Replay map growth by question');
  slider.oninput = replay;
  add(timeline, 'small', 'Move through your questions in the order added. Results show your current progress.');
  const index = add(browser, 'div', null, 'notes-index');
  const summary = add(index, 'div', null, 'note-caption');
  summary.setAttribute('role', 'status');
  const results = add(index, 'div');
  const caption = add(browser, 'div', null, 'note-legend');
  const hint = add(caption, 'span', 'Lines connect topics in the same question.');
  const outstanding = notes.filter(note => note.needsReview);
  const reviewOnly = button(caption, outstanding.length + ' to review', () => {
    openOnly = !openOnly;
    show('index');
  });
  const actions = add(browser, 'footer');
  button(actions, '← My Library', reports);
  button(actions, 'Export Markdown', () => download(book)).prepend(noteIcon('download'));

  const reader = add(container, 'article', null, 'note-reader');
  reader.tabIndex = -1;
  reader.setAttribute('aria-label', 'Notebook page');
  const date = new Intl.DateTimeFormat('en', {day:'numeric', month:'short', year:'numeric'});
  let selected, openOnly = false, view = book;
  let mark = drawTopicMap(ui, graph, view, page => openPage(page));

  function replay() {
    const n = slider.valueAsNumber;
    const latest = order[n - 1];
    step.textContent = n + ' / ' + notes.length + ' · ' + (latest.firstAt ? date.format(latest.firstAt) : 'Earlier notes');
    slider.setAttribute('aria-valuetext', step.textContent);
    view = indexNotes(order.slice(0, n).reverse());
    graph.replaceChildren();
    mark = drawTopicMap(ui, graph, view, page => openPage(page), book);
    openPage(latest, false);
  }

  function show(mode) {
    const list = mode === 'index';
    listTab.setAttribute('aria-pressed', list);
    mapTab.setAttribute('aria-pressed', mode === 'map');
    growthTab.setAttribute('aria-pressed', mode === 'growth');
    timeline.hidden = mode !== 'growth';
    caption.hidden = !timeline.hidden;
    reviewOnly.hidden = !outstanding.length;
    reviewOnly.setAttribute('aria-pressed', openOnly);
    graph.hidden = list;
    index.hidden = !list;
    if (mode === 'growth') return replay();
    if (view !== book) {
      view = book;
      graph.replaceChildren();
      mark = drawTopicMap(ui, graph, view, page => openPage(page));
      openPage(notes[0], false);
    }
    hint.textContent = list ? 'Most recent answers first' : 'Lines connect topics in the same question.';
    if (!list) return;
    results.replaceChildren();
    const matches = searchNotes(notes, search.value, openOnly);
    summary.textContent = matches.length + ' of ' + tally(notes.length, 'question');
    for (const note of matches) row(results, note, note.at ? date.format(note.at) : '');
    if (!matches.length) {
      add(results, 'p', 'No matching notes.');
      button(results, 'Clear filters', () => { search.value = ''; openOnly = false; show('index'); });
    }
    index.scrollTop = 0;
  }

  function row(parent, note, detail) {
    const b = button(parent, '', () => openPage(note), 'note-row');
    b.dataset.question = note.s.id;
    if (selected === note) b.setAttribute('aria-current', 'page');
    const meta = add(b, 'small', [note.area, note.temporary && 'Session', detail].filter(Boolean).join(' · '));
    if (note.needsReview) {
      meta.prepend(add(b, 'i', '', 'note-pin'));
      add(meta, 'span', 'To review. ', 'sr-only');
    }
    add(b, 'span', note.s.subject);
  }

  function topicLinks(topics, from) {
    const links = add(reader, 'div', null, 'note-links');
    for (const {id, title} of topics) {
      const page = view.pages.find(p => p.id === id);
      const edge = from && view.edges.find(e =>
        (e.a === from.id && e.b === id) || (e.b === from.id && e.a === id));
      const target = edge ? { topics: [from, page], shared: edge.shared } : page;
      const label = edge ? title + ' · ' + edge.shared.length : title;
      button(links, label, () => openPage(target)).prepend(noteIcon(id));
    }
  }

  function topicPage(page) {
    const connections = view.edges.filter(e => e.a === page.id || e.b === page.id);
    const areas = new Set(page.notes.map(n => n.area));
    const open = page.notes.filter(n => n.needsReview).length;
    add(reader, 'small', 'Topic  /  ' + tally(page.notes.length, 'question'), 'note-kicker');
    add(reader, 'h3', page.title);
    add(reader, 'p', page.prompt, 'note-prompt');
    const stats = [tally(areas.size, 'collection'), open + ' to review'];
    if (connections.length) stats.push(tally(connections.length, 'linked topic'));
    add(reader, 'p', stats.join(' · '), 'note-caption');
    if (connections.length) {
      add(reader, 'h4', 'Questions shared with other topics');
      topicLinks(view.pages.filter(p => p.id !== page.id && connections.some(e => e.a === p.id || e.b === p.id)), page);
    }
    add(reader, 'h4', 'Questions in this topic');
    for (const note of page.notes) row(reader, note, note.status);
  }

  function connectionPage({topics, shared}) {
    add(reader, 'small', tally(shared.length, 'shared question'), 'note-kicker');
    add(reader, 'h3', topics.map(t => t.title).join(' × '));
    topicLinks(topics);
    for (const note of shared) {
      row(reader, note, note.status);
      add(reader, 'p', note.s.rule, 'note-rule');
      add(reader, 'p', note.explanation);
    }
  }

  function questionPage(note) {
    const {s, area, status, temporary, attempts, at, outstanding} = note;
    const line = add(reader, 'div', null, 'note-meta');
    add(line, 'small', area, 'note-kicker');
    add(line, 'strong', status, outstanding ? 'unresolved' : '');
    add(reader, 'h3', s.subject);
    topicLinks(note.topics);
    add(reader, 'p', [temporary ? 'Ungraded · This session only' : 'BarMail', at && date.format(at),
      attempts && tally(attempts, note.firstAt ? 'attempt' : 'recorded attempt')].filter(Boolean).join(' · '), 'note-caption');
    add(reader, 'p', s.rule, 'note-rule');
    add(reader, 'p', note.explanation);
    const context = add(reader, 'details');
    add(context, 'summary', 'Question and preferred reply');
    add(context, 'p', s.body);
    if (outstanding) {
      const chosen = s.choices[outstanding.choiceIndex];
      if (chosen) {
        add(context, 'h4', 'Your reply');
        add(context, 'p', chosen.text);
        if (chosen.why) add(context, 'p', chosen.why);
      }
    }
    add(context, 'h4', 'Preferred reply');
    add(context, 'p', note.preferred.text);
    for (const {shelf, rule} of note.rules) {
      const source = add(reader, 'details');
      add(source, 'summary', shelf.citation + ' ' + rule.number + ' · ' + rule.title);
      add(source, 'p', shelf.snapshot, 'note-caption');
      add(source, 'p', rule.text);
    }
    if (s.sourceNote) add(reader, 'p', s.sourceNote, 'note-caption');
    if (s.authorityUrl) link(reader, 'Source record ↗', s.authorityUrl);
    if (s.sourceUrl) link(reader, 'Cited source ↗', s.sourceUrl);
    if (outstanding) button(reader, 'Review question →', () => review(outstanding, s, temporary), 'note-review');
    if (note.preview) {
      const label = note.preview.open ? 'To review' : 'Correct';
      add(reader, 'p', 'Ungraded practice this session · ' + label, 'note-caption');
      if (note.preview.open) button(reader, 'Review session practice →', () => review(note.preview, s, true), 'note-review');
    }
    const related = relatedNotes(view.notes, note).slice(0, 4);
    if (related.length) {
      add(reader, 'h4', 'Related questions');
      for (const match of related) row(reader, match.note, match.reason);
    }
  }

  function openPage(item, focus = true) {
    selected = item;
    mark(item.topics ? item.topics.map(t => t.id) : [item.id]);
    for (const b of results.children) {
      if (item.s && b.dataset.question === item.s.id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    reader.replaceChildren();
    button(reader, '↑ Browse notes', () => {
      body.scrollTop = 0;
      (graph.hidden ? listTab : mapTab).focus({preventScroll:true});
    }, 'note-up');
    if (item.shared) connectionPage(item);
    else if (item.s) questionPage(item);
    else topicPage(item);
    reader.scrollTop = 0;
    if (focus) {
      reader.focus({preventScroll:true});
      if (matchMedia('(max-width: 760px)').matches) {
        body.scrollTop += reader.getBoundingClientRect().top - body.getBoundingClientRect().top;
      }
    }
  }
  show('map');
  openPage(notes.find(n => n.s.id === questionId) || notes[0], false);
}
