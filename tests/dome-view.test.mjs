import test from 'node:test';
import assert from 'node:assert/strict';
import { gridToScreen } from '../js/engine/iso.js';
import { STREET_ASPECT, frameDome, marsDome } from '../js/engine/mars-dome.js';
import { WorldRenderer } from '../js/engine/renderer.js';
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
