import test from 'node:test';
import assert from 'node:assert/strict';
import { gridToScreen } from '../js/engine/iso.js';
import { STREET_ASPECT, frameDome, marsDome } from '../js/engine/mars-dome.js';
import { WorldRenderer, arrivalOffsets } from '../js/engine/renderer.js';
import { sunlight } from '../js/engine/lighting.js';
import { ZONES } from '../js/world/zones.js';

// Compute the real roof silhouette without rasterizing any canvas paths.
function streetBounds() {
  const original = globalThis.Path2D;
  globalThis.Path2D = class {
    moveTo() {} lineTo() {} closePath() {} ellipse() {} rect() {} addPath() {}
  };
  try {
    return marsDome(ZONES.street).bounds;
  } finally {
    if (original) globalThis.Path2D = original;
    else delete globalThis.Path2D;
  }
}
const bounds = streetBounds();
const ends = [gridToScreen(4,6),gridToScreen(76,6)];
const displays = [[1024,700],[1440,900],[390,844]];
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, `${a} should match ${b}`);

test('the sun crosses the street, shortens shadows at noon and fades at dusk', () => {
  const morning = sunlight(420, 0), noon = sunlight(720, 0), evening = sunlight(1020, 0);
  assert(morning.x > 0 && evening.x < 0);
  near(noon.x, 0);
  assert(noon.y < morning.y && noon.y < evening.y);
  assert(morning.opacity > 0);
  near(sunlight(1200, 1).opacity, 0);
});

test('three attorneys sharing a door are visible without moving their game positions', () => {
  const player = Object.freeze({ x: 3, y: 4 });
  const [first, second, walking, seated, away] = [{}, {}, { walking: true }, { activity: 'sitting' }, { x: 4 }]
    .map(extra => Object.freeze({ ...player, ...extra }));
  const offsets = arrivalOffsets(player, [first, second, walking, seated, away].map(actor => ({ actor })));
  assert.equal(offsets.size, 3);
  assert.equal(offsets.get(player), 0);
  assert(offsets.get(first) < 0 && offsets.get(second) > 0);
  const view = Object.assign(Object.create(WorldRenderer.prototype), { aspect: 1, offsets });
  assert.deepEqual(view.spritePoint(player), gridToScreen(3,4));
  assert(view.spritePoint(first).x < view.spritePoint(player).x);
  assert(view.spritePoint(second).x > view.spritePoint(player).x);
});

test('wide nameplates stay separate on a phone and offscreen visitors stay out of view', () => {
  const ctx = new Proxy({ measureText: () => ({ width: 115 }) }, { get: (obj, key) => obj[key] || (() => {}) });
  const view = Object.assign(Object.create(WorldRenderer.prototype), {
    ctx, aspect: 1, viewScale: .85, cam: { x: 0, y: 0 }, tagBoxes: [], canvas: { clientWidth: 390 },
  });
  for (const x of [70,32,108,-100,500]) view.drawNameTag({ name:'A long name' }, { x, y: 500 }, {}, {});
  assert.equal(view.tagBoxes.length, 3);
  for (const [i, plate] of view.tagBoxes.entries()) {
    assert(plate.center >= plate.width/2);
    if (i) assert(plate.base < view.tagBoxes[i-1].top);
  }
});

test('the overview fits the full dome from either end of the street', () => {
  for (const [w,h] of displays) {
    const [west,east] = ends.map(focus=>frameDome(bounds,focus,.60,w,h));
    near(west.x,east.x);
    near(west.y,east.y);
    const {x,y,scale} = west;
    assert.ok((bounds.left+x)*scale*STREET_ASPECT > 0);
    assert.ok((bounds.right+x)*scale*STREET_ASPECT < w);
    assert.ok((bounds.top+y)*scale > 0);
    assert.ok((bounds.bottom+y)*scale < h);
  }
});

test('zoom closes in continuously and the horizon recedes before mid zoom', () => {
  for (const [w,h] of displays) for (const focus of ends) {
    let previous = 0;
    for (let i=60; i<=200; i++) {
      const {scale,distance} = frameDome(bounds,focus,i/100,w,h);
      assert.ok(scale > previous);
      if (previous) assert.ok(scale-previous < .07);
      if (i===60) near(distance,1);
      if (i===61) assert.ok(distance > 0 && distance < 1);
      if (i>=63) near(distance,0);
      if (i>=76) near(scale,i/100);
      previous = scale;
    }
  }
});

test('door clicks and unscaled character art stay anchored to widened street tiles', () => {
  assert.ok(STREET_ASPECT > 1);
  const view = Object.create(WorldRenderer.prototype);
  view.aspect = STREET_ASPECT;
  for (const focus of ends) for (const zoom of [.6,.61,.68,.8,1,2]) {
    view.cam = frameDome(bounds,focus,zoom,1024,700);
    view.viewScale = view.cam.scale;
    for (const door of ZONES.street.portals) {
      const {x,y} = view.worldToScreen(door.x,door.y);
      const {gx,gy} = view.screenToWorld(x,y);
      near(gx,door.x);
      near(gy,door.y);
      const anchor = view.spritePoint(door);
      near((anchor.x+view.cam.x*view.aspect)*view.viewScale,x);
      near((anchor.y+view.cam.y)*view.viewScale,y);
    }
  }
});
