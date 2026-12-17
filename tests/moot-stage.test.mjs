import test from 'node:test';
import assert from 'node:assert/strict';
import { mootStage } from '../js/world/moot-stage.js';
import { Actor, facesAway } from '../js/entities/actor.js';
import { ZONES } from '../js/world/zones.js';
import { GALLERY_SEATS } from '../js/data/gallery.js';

const counsel = { pid: 'a', name: 'Lee', look: { hair: 5, suit: '#224466' } };
const watcher = { pid: 'b', name: 'Sam', look: { skin: 3, suit: '#334455' }, seat: 6 };

function theatre(t, reduced = false) {
  globalThis.window = { matchMedia: () => ({ matches: reduced }) };
  t.after(() => { delete globalThis.window; });
  const canvas = { clientWidth: 346, clientHeight: 200, dataset: {}, getContext: () => ctx };
  const actors = [], labels = [];
  const ctx = new Proxy({
    canvas, measureText: text => ({ width: text.length * 6 }), fillText: text => labels.push(text),
  }, { get: (target, key) => target[key] ?? (() => ctx) });
  t.mock.method(Actor.prototype, 'draw', function () {
    actors.push({ ...this, walking: this.walking });
  });
  return { stage: mootStage(canvas), canvas, actors, labels };
}

test('the stage seats real visitors, leaves excluded chairs empty and isolates the game clock', t => {
  const normalBench = ZONES.courtroom.props.find(p => p.type === 'scotusbench');
  const getCourt = normalBench.getCourt;
  const { stage, actors, labels, canvas } = theatre(t);
  const state = { counsel, watchers: [watcher], me: 'b', view: 'gallery', panel: ['scj-109'], jid: 'scj-109', speaking: true };
  stage.render(100, state);
  const player = actors.find(a => a.look === counsel.look);
  const guest = actors.find(a => a.look === watcher.look);
  assert.deepEqual([player.x, player.y, player.activity], [12, 5.62, 'arguing']);
  assert.ok(facesAway(player.activity, player.backView));
  assert.deepEqual({ x: guest.x, y: guest.y }, GALLERY_SEATS[watcher.seat]);
  assert.ok(facesAway(guest.activity, guest.backView));
  assert.deepEqual(actors.map(a => a.look.robotJustice).filter(Boolean), ['Roberts']);
  assert.ok(labels.includes('You') && labels.includes('Roberts') && labels.includes('Lee · Counsel'));
  assert.equal(normalBench.getCourt, getCourt);
  const count = actors.length;
  stage.render(500, state);
  assert.equal(actors.length, count);
  stage.render(700, { ...state, panel: [] });
  assert.equal(canvas.dataset.speaker, '');
  stage.stop();
  stage.render(900, state);
  assert.equal(canvas.dataset.speaker, '');
});

for (const reduced of [false, true]) {
  test('counsel walks up only at the start, reduced motion ' + reduced, t => {
    const { stage, canvas, actors } = theatre(t, reduced);
    stage.render(100, { counsel, walkIn: true });
    assert.equal(canvas.dataset.lectern, reduced ? 'a' : '');
    assert.equal(actors.find(a => a.look === counsel.look).walking, !reduced);
    stage.render(1200, { counsel });
    assert.equal(canvas.dataset.lectern, 'a');
  });
}
