// The desks are 96 world pixels apart. Keep the brass and enamel plaque
// facing the viewer, with enough room for two full-size lines of lettering.
const WIDTH = 92;
const TITLE = 'bold 10px Arial, sans-serif';
const NAME = 'bold 12px Verdana, sans-serif';
const layouts = new WeakMap();
const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter();
function letters(text) {
  return segmenter ? Array.from(segmenter.segment(text), part => part.segment) : Array.from(text);
}

function layout(ctx, prop) {
  const id = prop.deskId || '';
  const detail = prop.occupant ? prop.deskLabel : prop.deskOwner ? 'Away' : '';
  const title = detail ? `${id} · ${detail}` : `Desk ${id}`;
  const name = prop.occupant || prop.deskOwner || (prop.assignment ? 'Unassigned' : 'Open');
  const cached = layouts.get(prop);
  if (cached?.title === title && cached.name === name) return cached;

  ctx.font = TITLE;
  const heading = letters(title);
  const wide = text => ctx.measureText(text).width > WIDTH - 22;
  if (wide(title)) {
    while (heading.length && wide(heading.join('') + '…')) heading.pop();
    heading.push('…');
  }
  ctx.font = NAME;
  const fits = text => ctx.measureText(text).width <= WIDTH - 10;
  const lines = [name];
  if (!fits(name)) {
    const first = letters(name), rest = [];
    while (first.length && !fits(first.join(''))) rest.unshift(first.pop());
    // Prefer the natural word break when the entire surname will fit.
    const space = first.lastIndexOf(' ');
    if (space > 0 && fits(first.slice(space + 1).concat(rest).join(''))) {
      rest.unshift(...first.splice(space));
    }
    lines[0] = first.join('').trimEnd();
    // Preserve trailing digits that distinguish otherwise identical usernames.
    if (!fits(rest.join('').trimStart())) {
      while (rest.length && !fits('…' + rest.join(''))) rest.shift();
      rest.unshift('…');
    }
    lines.push(rest.join('').trimStart());
  }
  const result = { title, name, heading: heading.join(''), lines };
  layouts.set(prop, result);
  return result;
}

export function drawDeskPlate(ctx, ox, oy, prop) {
  ctx.save();
  const { heading, lines } = layout(ctx, prop);
  // Wrap upwards so even the longest plate stays clear of the entrance.
  const center = ox + 8, height = 20 + 14 * lines.length, top = oy + 30 - height;
  ctx.translate(center, top);
  const brass = ctx.createLinearGradient(-WIDTH / 2, 0, WIDTH / 2, height);
  ['#be8237', '#ffeda8', '#efbf6b', '#ffe59b', '#b07330'].forEach((c, i) => brass.addColorStop(i/4, c));
  ctx.beginPath();
  ctx.roundRect(-WIDTH / 2, 0, WIDTH, height, 4);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.strokeStyle = '#362015';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#402511';
  for (const x of [-39, 39]) {
    ctx.beginPath();
    ctx.arc(x, 7, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = TITLE;
  ctx.fillText(heading, 0, 7.5);
  ctx.fillStyle = prop.occupant ? '#103d36' : '#2b2422';
  ctx.beginPath();
  ctx.roundRect(-WIDTH / 2 + 2, 14, WIDTH - 4, height - 16, 2);
  ctx.fill();
  ctx.fillStyle = '#fff5dd';
  ctx.font = NAME;
  lines.forEach((line, i) => ctx.fillText(line, 0, 23.5 + i * 14));
  ctx.restore();
  return { center, width: WIDTH, top, base: top + height };
}
