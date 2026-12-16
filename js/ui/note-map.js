// Every line in the map has at least one question in common. Use native
// buttons over the SVG so the map works with a keyboard and touch, too.
const symbols = {
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  map: 'M6 7L16 5M7 9L12 17M18 8L15 16M7 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M21 5a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M16 19a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0',
  list: 'M8 5H21M8 12H21M8 19H21M3 5h.5M3 12h.5M3 19h.5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  conflicts: 'M12 3V21M7 21H17M3 6H21M5 6L1.5 14Q5 18 8.5 14L5 6M19 6L15.5 14Q19 18 22.5 14L19 6M2 14H8M16 14H22',
  confidentiality: 'M5 10H19V21H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  contact: 'M4 4H20V16H10L5 20V16H3V4ZM7 8h10M7 12h6',
  clients: 'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20Q3 14 11 14M13 18l3 3 6-7',
  scope: 'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2Q2 14 10 14T18 19V21M17 4Q23 7 17 11M18 14Q22 15 22 20',
  property: 'M2 6H10L12 9H22L20 20H4ZM3 11H21',
  fees: 'M5 3H19V21L15.5 19 12 21 8.5 19 5 21ZM15 7H10a2 2 0 0 0 0 4H14a2 2 0 0 1 0 4H9M12 5v12',
  outreach: 'M3 9H9L19 4V19L9 14H3ZM9 9V14L11 20H7L5 14M22 10v3',
  courts: 'M2 8L12 3 22 8ZM5 11V17M10 11V17M14 11V17M19 11V17M3 18H21M2 21H22',
  evidence: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6M7 7h4',
  integrity: 'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12l3 3 5-6',
  reporting: 'M5 22V4C10 1 15 8 20 4V14C15 18 10 11 5 14',
  practice: 'M2 7H22V20H2ZM8 7V4H16V7M2 12Q12 16 22 12M12 12V16',
};

export function noteIcon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', symbols[name] || symbols.book);
  svg.append(path);
  return svg;
}

// Stagger the rows, reserving the middle for the most connected subjects.
// Coordinates are percentages of the available space, independent of screen size.
const rows = [[], [1], [2], [1,2], [2,2], [2,1,2], [2,2,2], [2,3,2],
  [3,2,3], [2,3,2,2], [2,3,2,3], [3,2,3,3], [2,3,2,3,2], [3,2,3,2,3]];

export function topicLayout({ pages, edges }) {
  const layout = rows[pages.length];
  const slots = [];
  layout.forEach((count, row) => {
    const offset = row % 2 ? 1 : -1;
    const gap = Math.min(100 / layout.length, 47);
    const y = 47 + (row - (layout.length - 1) / 2) * gap;
    const columns = count === 3 ? [17, 50, 83] : count === 2 ? [29 + offset * 4, 71 + offset * 4] : [50];
    columns.forEach((x, i) => slots.push({
      x, y: y + (i % 2 ? 1 : -1) * offset * (layout.length > 3 ? 1 : 3),
    }));
  });
  const distance = p => Math.hypot(p.x - 50, p.y - 47);
  slots.sort((a,b) => distance(a) - distance(b));
  const degree = id => edges.filter(edge => edge.a === id || edge.b === id).length;
  const byLinks = [...pages].sort((a,b) => degree(b.id) - degree(a.id) || b.notes.length - a.notes.length);
  return new Map(byLinks.map((page, i) => [page.id, slots[i]]));
}

export function drawTopicMap(ui, root, book, choose, layout = book) {
  const { add, button } = ui;
  const { pages, edges } = book;
  // Keep the same coordinates across slider steps so a new topic appears
  // without moving the topics the player was already following.
  const positions = topicLayout(layout);
  const plot = add(root, 'div', null, 'note-plot');
  plot.style.setProperty('--rows', rows[layout.pages.length].length);
  plot.classList.toggle('dense', layout.pages.length > 8);
  plot.classList.toggle('sparse', layout.pages.length < 5);
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.setAttribute('aria-hidden', 'true');
  lines.setAttribute('viewBox', '0 0 100 100');
  lines.setAttribute('preserveAspectRatio', 'none');
  plot.append(lines);
  const paths = edges.map(({a,b,shared}) => {
    const p = positions.get(a), q = positions.get(b);
    const path = document.createElementNS(lines.namespaceURI, 'path');
    const cx = (p.x + q.x) / 2 - (q.y - p.y) * .13;
    const cy = (p.y + q.y) / 2 + (q.x - p.x) * .13;
    path.setAttribute('d', 'M' + p.x + ' ' + p.y + ' Q' + cx + ' ' + cy + ' ' + q.x + ' ' + q.y);
    path.setAttribute('stroke-width', 1 + Math.min(3, shared.length) * .45);
    lines.append(path);
    return {a, b, path};
  });

  const buttons = pages.map(page => {
    const {x, y} = positions.get(page.id);
    const amount = page.notes.length;
    const open = page.notes.filter(n => n.needsReview).length;
    const b = button(plot, '', () => choose(page), 'note-node');
    b.dataset.tint = layout.pages.findIndex(p => p.id === page.id) % 3;
    b.style.left = x + '%';
    b.style.top = y + '%';
    b.style.setProperty('--growth', Math.min(16, 4 * Math.log2(amount)) + 'px');
    b.setAttribute('aria-label', page.title + ', ' + amount + (amount === 1 ? ' question' : ' questions') + ', ' + open + ' to review');
    const disk = add(b, 'span', null, 'note-disk');
    disk.append(noteIcon(page.id));
    if (open) add(disk, 'span', null, 'note-pin');
    const label = add(b, 'span', page.title);
    add(label, 'b', ' ' + amount);
    return {b, page};
  });
  return active => {
    for (const {b, page} of buttons) b.setAttribute('aria-pressed', active.includes(page.id));
    for (const {a,b,path} of paths) {
      path.classList.toggle('lit', active.includes(a) || active.includes(b));
      path.classList.toggle('shared', active.includes(a) && active.includes(b));
    }
  };
}
