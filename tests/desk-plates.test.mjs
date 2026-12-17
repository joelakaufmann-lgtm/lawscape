import test from 'node:test';
import assert from 'node:assert/strict';
import { gridToScreen } from '../js/engine/iso.js';
import { WorldRenderer } from '../js/engine/renderer.js';
import { PROPS } from '../js/world/props.js';
import { ZONES } from '../js/world/zones.js';

const zone = ZONES.associates;
const desks = zone.props.filter(p => p.type === 'opendesk');
function plateCanvas() {
  const text = [];
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop() {} }),
    measureText(value) {
      const size = Number.parseFloat(this.font.match(/[\d.]+px/)[0]);
      return { width: [...value].reduce((n, c) => n + size * (c === 'W' ? 1 : .55), 0) };
    },
    fillText(value, x, y, maxWidth) {
      text.push({ value, y, font: this.font, width: this.measureText(value).width, maxWidth });
    },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  return { ctx, text };
}

function overlaps(a, b) {
  return Math.abs(a.center - b.center) < (a.width + b.width) / 2 && a.top < b.base && a.base > b.top;
}

test('a desk updates its plate on claim, departure, reassignment and vacancy', () => {
  const desk = { ...desks[0] };
  const { ctx, text } = plateCanvas();
  function draw() {
    text.length = 0;
    PROPS.opendesk.draw(ctx, 0, 0, desk);
    return text.map(line => line.value);
  }
  assert.deepEqual(draw(), ['Desk A1', 'Open']);
  Object.assign(desk, { occupant: 'Pat Jones', deskOwner: 'Pat Jones', deskLabel: 'Torts' });
  assert.deepEqual(draw(), ['A1 · Torts', 'Pat Jones']);
  desk.occupant = null;
  assert.deepEqual(draw(), ['A1 · Away', 'Pat Jones']);
  desk.deskOwner = 'Alexandra Constantine';
  assert.deepEqual(draw(), ['A1 · Away', 'Alexandra', 'Constantine']);
  Object.assign(desk, { deskOwner: '', assignment: 'Desk A1 · Unassigned' });
  assert.deepEqual(draw(), ['Desk A1', 'Unassigned']);
});

test('even the widest usernames fit at reading size with distinct endings on all ten desks', () => {
  const boxes = desks.map((desk, index) => {
    const { ctx, text } = plateCanvas();
    const { x, y } = gridToScreen(desk.x, desk.y);
    const occupant = 'W'.repeat(23) + index;
    const prop = { ...desk, deskLabel: 'International Litigation', occupant };
    const box = PROPS.opendesk.draw(ctx, x, y, prop);
    assert.ok(prop.interact.label(prop).includes(occupant), 'hover retains the complete username');
    assert.match(text[0].value, /…$/);
    assert.equal(text.length, 3);
    assert.ok(text.at(-1).value.endsWith(String(index)));
    for (const [i, line] of text.entries()) {
      assert.ok(line.width < box.width - 6);
      assert.ok(line.y > 0 && line.y < box.base - box.top);
      assert.equal(line.maxWidth, undefined, 'no horizontal font compression');
      if (i) assert.match(line.font, /12px/);
    }
    return box;
  });
  for (const [i, a] of boxes.entries()) {
    assert.ok(!boxes.slice(i + 1).some(b => overlaps(a, b)));
  }
});

test('desk plates reserve space for multiplayer tags and preserve activity and flair', () => {
  const { ctx, text } = plateCanvas();
  const desk = { ...desks[0], occupant: 'Pat Jones' };
  const plate = { ...PROPS.opendesk.draw(ctx, 100, 100, desk), desk };
  const view = Object.assign(Object.create(WorldRenderer.prototype), {
    ctx, aspect: 1, viewScale: 1, cam: { x: 0, y: 0 }, tagBoxes: [plate], canvas: { clientWidth: 600 },
  });
  text.length = 0;
  const remote = { name: desk.occupant, label: 'At my desk' };
  view.drawNameTag(remote, { x: 132, y: 84 }, desk.seat, zone);
  assert.deepEqual(text, [], 'no duplicate name or generic status above the desk');
  view.drawNameTag({ ...remote, label: 'Reading', flair: ['Advocate'] }, { x: 132, y: 84 }, desk.seat, zone);
  assert.deepEqual(text.map(line => line.value), ['Reading', 'Advocate']);
  view.drawNameTag({ name: 'Visitor' }, { x: 110, y: 211 }, {}, zone);
  assert.equal(text.at(-1).value, 'Visitor');
  assert.ok(view.tagBoxes.filter(b => b !== plate).every(b => !overlaps(plate, b)));
});
